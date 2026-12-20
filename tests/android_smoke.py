"""Play through first launch, battle and HUD editing on a clean Android emulator."""
import re
import subprocess as sp
import time
import xml.etree.ElementTree as ET
from pathlib import Path

def adb(*args):
    return sp.check_output(["adb",*map(str,args)],timeout=35)

def photo(name):
    Path(name+".png").write_bytes(adb("exec-out","screencap","-p"))

def screen(name, expected):
    for attempt in range(4):
        try:
            time.sleep(2)
            path="/sdcard/%s%d.xml"%(name,attempt)
            adb("shell","uiautomator","dump",path)
            tree=adb("exec-out","cat",path)
            root=ET.fromstring(tree)
        except (ET.ParseError,sp.SubprocessError):
            photo(name+'-wait')
            continue
        items={}
        for node in root.iter('node'):
            key=(node.get('text') or node.get('content-desc') or '').lower()
            if key:
                x,y,u,v=map(int,re.findall(r'\d+',node.get('bounds')))
                items.setdefault(key,((x+u)//2,(y+v)//2))
        print(name,items,flush=True)
        Path(name+".xml").write_bytes(tree)
        photo(name)
        if "got it" in items:
            tap(items,"got it")
        elif any(expected in key for key in items):
            return items
        elif name=="barok" and 'entrar em barok' in items:
            tap(items,'entrar em barok')
        elif name=="intro" and 'começar' in items:
            tap(items,'começar')
    raise AssertionError(name+": "+expected)

def tap(items,key):
    pos=next((v for k,v in items.items() if key in k),None)
    assert pos, key+" not found"
    adb("shell","input","tap",*pos)
    time.sleep(2.5)

time.sleep(12)
adb("shell","pidof","com.painelrpg.eclipse")
tap(screen('lobby','começar'),'começar')
tap(screen('intro','entrar em barok'),'entrar em barok')
pad=screen('barok','magia')
tap(pad,'magia')
tap(pad,'rolar')
photo('duelo')
tap(pad,'pausa')
tap(screen('pausa','editar hud'),'editar hud')
editor=screen('editor','salvar')
if 'rolar' in editor:
    x,y=editor['rolar']
    adb('shell','input','swipe',x,y,x-34,y-16,450)
    time.sleep(1)
    photo('editor-movido')
tap(editor,'salvar')
screen('opcoes','configurações')
adb('shell','pidof','com.painelrpg.eclipse')
