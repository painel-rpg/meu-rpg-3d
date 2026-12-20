"""Exercise on-device controls in a fresh emulator; visual evidence goes to the workflow artifact."""
import re
import subprocess as sp
import time
import xml.etree.ElementTree as ET
from pathlib import Path

def adb(*args):
    return sp.check_output(["adb",*map(str,args)])

def screen(name):
    Path(name+".png").write_bytes(adb("exec-out","screencap","-p"))
    for _ in range(3):
        if b"dumped" in adb("shell","uiautomator","dump","/sdcard/window.xml"): break
    tree=adb("exec-out","cat","/sdcard/window.xml")
    Path(name+".xml").write_bytes(tree)
    Path(name+".png").write_bytes(adb("exec-out","screencap","-p"))
    root=ET.fromstring(tree)
    items={}
    for item in root.iter('node'):
        key=(item.get('text') or item.get('content-desc') or '').lower()
        if key:
            x,y,u,v=map(int,re.findall(r'\d+',item.get('bounds')))
            items.setdefault(key,((x+u)//2,(y+v)//2))
    print(name, sorted(items), flush=True)
    return items

def tap(items,key):
    coord=next((v for k,v in items.items() if key in k),None)
    assert coord, key+" not found"
    adb("shell","input","tap",*coord)
    time.sleep(3)

time.sleep(13)
adb("shell","pidof","com.painelrpg.eclipse")
items=screen('inicio')
if 'got it' in items:
    tap(items,'got it')
    time.sleep(6)
items=screen('lobby')
tap(items,'começar')
tap(screen('intro'),'entrar em barok')
time.sleep(2)
pad=screen('barok')
tap(pad,'magia')
tap(pad,'rolar')
time.sleep(1)
pad=screen('duelo')
tap(pad,'pausa')
tap(screen('pausa'),'editar hud')
tap(screen('editor'),'salvar')
assert 'configurações' in screen('opcoes')
