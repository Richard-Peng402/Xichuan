"""Render edition:frame selections using Cycles, without writing to source files."""
import bpy,sys,time,argparse
from pathlib import Path
top=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser()
parser.add_argument('views',nargs='+')
parser.add_argument('--output',type=Path,default=top/'previews/play')
parser.add_argument('--width',type=int,default=1800)
parser.add_argument('--samples',type=int,default=22)
parser.add_argument('--metal',action='store_true')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
args.output.mkdir(parents=True,exist_ok=True)
loaded=None
for key in args.views:
    name,frame=key.split(':')
    t=time.monotonic()
    if name!=loaded:
        bpy.ops.wm.open_mainfile(filepath=str(top/'models/playable'/(name+'.blend')),load_ui=False)
        loaded=name
    s=bpy.context.scene
    s.frame_set(int(frame))
    if args.metal:
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type='METAL'
        prefs.refresh_devices()
        for d in prefs.devices:d.use=d.type=='METAL'
        if any(d.use for d in prefs.devices):s.cycles.device='GPU'
    w,h=s.render.resolution_x,s.render.resolution_y
    s.render.resolution_y=round(args.width*h/w)
    s.render.resolution_x=args.width
    s.render.resolution_percentage=100
    s.cycles.samples=args.samples
    s.render.filepath=str(args.output/('blender-'+name+'-'+frame+'.png'))
    assert s.camera is not None
    bpy.ops.render.render(write_still=True)
    print('Rendered',name,frame,s.camera.name,round(time.monotonic()-t,2),'seconds',flush=True)
