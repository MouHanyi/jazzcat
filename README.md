# JazzCat

Windows x64 爵士乐生成器 · Demo 0.2.2

完整解压到可写目录，双击 JazzCat.exe。需要 Windows 10/11 和 Microsoft Edge WebView2 Runtime。程序使用本机回环连接，无需启动游戏、安装开发工具或登录。保留整个文件夹。

1. 在舞台上方选择曲目、风格、速度与预设。点击 Play 试听，旁边的循环按钮会让每一轮重新抽取。鼠标静止 3.5 秒后菜单和播放区收起，移动即可显示。
2. 点击乐器打开详情。左侧模型自动旋转，拖动可改变视角，滚轮可缩放。三角钢琴可点击「键盘近景」查看完整的 88 键。右侧「演奏」调整当前风格支持的技法，「混音与 EQ」调整音量、声像、空间混响和均衡。Esc 返回舞台。
3. 「总谱」显示旋律、钢琴伴奏、贝斯、鼓组和启用时的吉他六线谱。点击五线谱音符或拖动进度条起播。「高级」可调整音型权重、和弦排列与独听。导出 MP3 使用当前混音。
4. 每次启动载入 default，Felix 保留 0.2.0 的演奏参数。两套预设分别自动保存到当前 Windows 用户的本地数据目录，不会覆盖内置规则。音型编辑窗口使用自己的保存按钮。独听、播放位置和临时抽取结果不写入预设。

空间混响初始为 0，在原有钢琴、鼓组混响之外额外添加。钢琴和吉他切换伴奏时保留各自的音量与效果。

## 本机鼓组

启动时优先检查程序旁的 HQJazzKit 目录，其次检查 `%LOCALAPPDATA%\JazzCat\HQJazzKit`。可放入自己获授权的同名 WAV，名称为 Ride、Crash、HHClosed、HHOpen、HHPedal、Kick1、SnareHit、SnareSide、Tom2、Tom3、Tom4 加 2、5、7 三档力度，例如 Ride7.wav。点鼓组查看发现的采样数量。私有发布包附带 33 个本机鼓采样，仅限个人使用，源码不包含这些额外采样，缺失的鼓件使用合成音，鼓刷采样随包提供。

JazzCat 提供 Swing Jazz 和 Bossa Nova 两种风格。五首内置曲目用于选择旋律和和声，变奏根据本地规则生成。第三方模型、乐器采样和依赖见 [CREDITS.md](CREDITS.md)。

## 开发

TODO 商用前替换本机鼓组或核实再分发授权。

启用 Git LFS 后检出 main 分支。在 Windows 上使用 .NET 8 SDK。

    git lfs pull
    dotnet run
    dotnet publish -c Release -r win-x64 --self-contained true

网页资源已随源码提供。修改三维展示代码后运行 npm ci 和 npm run build。测试接口通过 JazzCat.exe --test 启动，地址写入标准输出。

