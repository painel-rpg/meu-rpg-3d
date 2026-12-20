"""Build the offline game from this repository's unmodified Capacitor shell.
Requires Python 3.11+, cryptography, Inkscape. Never put the signing key in git.
"""
import os, struct, sys, io, subprocess, zipfile
from pathlib import Path
from datetime import datetime, timezone, timedelta
from hashlib import sha256
from functools import cache
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization as ser
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.x509.oid import NameOID

ROOT = Path(__file__).resolve().parent.parent
SHELL_HASH = "88cc10314427e0fa8cc1e801befa080afac907859624b6900653361617689c49"
u16 = lambda a, i: struct.unpack_from('<H', a, i)[0]
u32 = lambda a, i: struct.unpack_from('<I', a, i)[0]
word = lambda i: struct.pack('<I', i)
qword = lambda i: struct.pack('<Q', i)
lp = lambda s: word(len(s)) + s
put = lambda a, i, n: struct.pack_into('<I', a, i, n)


def pool(xml):
    assert u16(xml, 8) == 1 and u32(xml, 20) == u32(xml, 24) == 0
    for i in range(u32(xml, 16)):
        start = 8 + u32(xml, 28) + u32(xml, 36 + 4*i)
        yield xml[start+2:start+2+2*u16(xml, start)].decode("utf-16-le")


def chunks(xml):
    off = 8 + u32(xml, 12)
    while off < len(xml):
        n = u32(xml, off+4)
        assert 8 <= n <= len(xml)-off
        yield bytearray(xml[off:off+n])
        off += n


def manifest(xml):
    strings = list(pool(xml))
    names = strings.copy()
    # The only debuggable attribute is removed. Its ID slot can now hold orientation.
    slot = names.index('debuggable')
    strings[slot] = 'screenOrientation'
    strings[strings.index('1.0')] = '1.1.0'
    strings.append('android.permission.VIBRATE')
    raw, offsets = bytearray(), bytearray()
    for name in strings:
        offsets += word(len(raw))
        b = name.encode('utf-16-le')
        raw += struct.pack('<H', len(b)//2) + b + bytes(2)
    raw += bytes(-len(raw) % 4)
    base = 28 + len(offsets)
    data = bytearray(xml[:8]) + struct.pack('<HHIIIIII', 1, 28, base+len(raw), len(strings), 0, 0, base, 0)
    data += offsets + raw
    add_vibration = False
    pair = bytearray()
    for chunk in chunks(xml):
        kind = u16(chunk, 0)
        if kind == 0x180:
            put(chunk, 8+slot*4, 0x0101001e)
        if kind == 0x102:
            tag = names[u32(chunk, 20)]
            attrs = [chunk[i:i+20] for i in range(36, len(chunk), 20)]
            if tag == 'manifest':
                for a in attrs:
                    if names[u32(a, 4)] == 'versionCode':
                        put(a, 16, 2)
            if tag == 'application':
                attrs = [a for a in attrs if u32(a, 4) != slot]
            if tag == 'activity':
                attr = struct.pack('<IIIHBBI', names.index('http://schemas.android.com/apk/res/android'), slot, 0xffffffff, 8, 0, 16, 6)
                attrs.insert(-1, attr)
            chunk = chunk[:36] + b''.join(attrs)
            struct.pack_into('<H', chunk, 28, len(attrs))
            put(chunk, 4, len(chunk))
            if tag == 'uses-permission' and names[u32(chunk, 52)] == 'android.permission.INTERNET':
                pair = chunk.copy()
                put(pair, 52, len(strings)-1)
                if u32(pair, 44) != 0xffffffff:
                    put(pair, 44, len(strings)-1)
                add_vibration = True
        data += chunk
        if kind == 0x103 and add_vibration:
            data += pair + chunk
            add_vibration = False
    put(data, 4, len(data))
    assert list(pool(data)) == strings
    return data


@cache
def icon(size):
    return subprocess.check_output(['inkscape', str(ROOT/'android/seal.svg'), '--export-type=png',
                                    '--export-width='+str(size), '--export-filename=-'])


def archive(shell):
    if sha256(shell.read_bytes()).hexdigest() != SHELL_HASH:
        raise ValueError('Expected original app-debug.apk from Actions artifact 17338010889')
    stream = io.BytesIO()
    with zipfile.ZipFile(shell) as base, zipfile.ZipFile(stream,'w') as out:
        def write(name, content, stored=False):
            ent = zipfile.ZipInfo(name, (2026,12,20,0,0,0))
            ent.compress_type = zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
            if stored:
                pos = stream.tell()+30+len(name.encode())
                if pos%4:
                    pad = -(pos+6)%4
                    ent.extra = struct.pack('<HHH', 0xd935, pad+2, 4)+bytes(pad)
            out.writestr(ent,content)
        for ent in base.infolist():
            name = ent.filename
            if name.startswith('assets/public/') and not name.endswith(('/cordova.js','/cordova_plugins.js')):
                continue
            if name.startswith('META-INF/') and name.endswith(('.SF','.MF','.RSA','.DSA','.EC')):
                continue
            buf = base.read(ent)
            if name == 'AndroidManifest.xml':
                buf = manifest(buf)
            elif name.startswith('res/mipmap') and name.endswith('.png'):
                buf = icon(int.from_bytes(buf[16:20],'big'))
            elif name.endswith('/splash.png'):
                buf = icon(512)
            write(name,buf,ent.compress_type==0)
        for f in [ROOT/'index.html',*sorted((ROOT/'src').rglob('*.js')),*sorted((ROOT/'styles').glob('*.css'))]:
            write('assets/public/'+f.relative_to(ROOT).as_posix(),f.read_bytes())
    return stream.getvalue()


def signer(path):
    if path.exists():
        key=ser.load_pem_private_key(path.read_bytes(),None)
    else:
        key=rsa.generate_private_key(public_exponent=65537,key_size=3072)
        with os.fdopen(os.open(path,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600),'wb') as f:
            f.write(key.private_bytes(ser.Encoding.PEM,ser.PrivateFormat.PKCS8,ser.NoEncryption()))
    subject=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'Eclipse de Celestria - Teste')])
    start=datetime(2025,1,1,tzinfo=timezone.utc)
    cert=(x509.CertificateBuilder().subject_name(subject).issuer_name(subject).public_key(key.public_key())
          .serial_number(20261220).not_valid_before(start).not_valid_after(start+timedelta(days=15000))
          .sign(key,hashes.SHA256()))
    return key,cert.public_bytes(ser.Encoding.DER)


def sign(apk,key,cert):
    # APK Signature Scheme v2, RSA PKCS#1 v1.5 / SHA-256, minSdk 24
    eocd=bytearray(apk[-22:])
    assert eocd[:4]==b'PK\x05\x06' and not u16(eocd,20)
    off=u32(eocd,16)
    entries,central=apk[:off],apk[off:-22]
    parts=[]
    for section in (entries,central,eocd):
        for i in range(0,len(section),1048576):
            parts.append(sha256(b'\xa5'+lp(section[i:i+1048576])).digest())
    digest=sha256(b'\x5a'+word(len(parts))+b''.join(parts)).digest()
    alg=word(0x0103)
    signed=lp(lp(alg+lp(digest)))+lp(lp(cert))+lp(b'')
    signature=key.sign(signed,padding.PKCS1v15(),hashes.SHA256())
    pub=key.public_key().public_bytes(ser.Encoding.DER,ser.PublicFormat.SubjectPublicKeyInfo)
    entry=lp(signed)+lp(lp(alg+lp(signature)))+lp(pub)
    value=word(0x7109871a)+lp(lp(entry))
    pair=qword(len(value))+value
    size=qword(len(pair)+24)
    block=size+pair+size+b'APK Sig Block 42'
    put(eocd,16,off+len(block))
    return entries+block+central+eocd


if __name__=='__main__':
    shell,secret,dest=map(Path,sys.argv[1:4])
    if ROOT in secret.resolve().parents:
        raise ValueError('Keep the signing key outside this repository')
    apk=sign(archive(shell),*signer(secret))
    dest.write_bytes(apk)
    print(dest.name,len(apk),sha256(apk).hexdigest())
