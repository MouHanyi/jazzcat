# ninelives · 3D 乐器

尼龙弦古典吉他、四弦低音提琴与爵士鼓组均为 ninelives 原创建模。模型生成代码见 ui/instruments.mjs，运行时材质见 ui/finish.mjs。三角钢琴沿用下方的 Grand Atelier 模型，ui/workshop.mjs 增加立体琴弦、琴盖镶线、铰链和琴凳五金。舞台、霓虹字、灯具和反射环境由 ui/club.mjs、ui/marquee.mjs 和 ui/lighting.mjs 在本地生成。界面使用系统字体。

Three.js (MIT), abcjs (MIT) and @breezystack/lamejs (LGPL) licenses are included in vendor/.
Model rendering uses Three.js. LameJS runs as a separate replaceable worker library.
Source for LameJS 1.2.7 — https://registry.npmjs.org/@breezystack/lamejs/-/lamejs-1.2.7.tgz

Piano and guitar samples — Assets/StreamingAssets/Grand/*CREDITS.txt
Upright bass — Upright/README.md and Upright/sneaky/LICENSE.txt
Brush samples — Assets/StreamingAssets/BrushKit/SOURCE.txt and LICENSE.txt
Accompaniment rules — Assets/StreamingAssets/ThirdPartyNotices/Accompaniment/
Chord shapes — Assets/StreamingAssets/Accompaniment/Guitar/LICENSE.txt
Chart references — OpenBook, https://github.com/veltzer/book-openbook/tree/b8f1e288c74da04f494c6a5d88ec62c46b3985ed/src/openbook
Autumn Leaves (Laurent), All The Things You Are (Fake), Fly Me to the Moon (Fake), The Girl from Ipanema (Fake), Blue Bossa (Real).

## Concert grand

Grand Atelier by anionex and astra · https://github.com/Anionex/grand-atelier/tree/3a5fe1d96135136afbf3dfa29bc23017e091c56b
Adapted from the procedural piano model. Exported a static open-lid GLB with the 88 keytops, bench and pedals, omitting hidden action internals and the middle-C guide. ninelives adds its own lighting and close-up camera.

MIT License

Copyright (c) 2026 anionex

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
