"""Verify web renditions, including all frames, with OpenCV."""
from pathlib import Path
import cv2

folder = Path(__file__).resolve().parents[1]/'public/prologue'
for i in range(1,6):
    for suffix, target in [('',(3840,2160)),('-small',(1280,720))]:
        name = f'{i}{suffix}.mp4'
        cap = cv2.VideoCapture(str(folder/name))
        assert cap.isOpened(), name
        assert cap.get(cv2.CAP_PROP_FPS) == 24, name
        count = 0
        first = None
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            assert frame.shape[:2] == target[::-1], name
            small = cv2.resize(frame, (128,72))
            assert small.std() > 10 and small.mean() > 5, (name, count)
            if first is None:
                first = small
            count += 1
        cap.release()
        assert count == 144 and cv2.absdiff(first, small).mean() > 2, name
        print(name, target, count, 'frames', flush=True)