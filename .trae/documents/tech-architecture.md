## 1. 架构设计

```mermaid
graph TD
    subgraph "UI层 (React + Canvas)"
        A["走带控制组件"]
        B["轨道机架组件"]
        C["时间轴编辑器 (Canvas)"]
        D["钢琴卷帘编辑器 (Canvas)"]
        E["自动化编辑器 (Canvas)"]
        F["合成器/采样器/鼓机面板"]
        G["效果器机架面板"]
    end

    subgraph "状态管理层 (Zustand)"
        H["工程状态 Store"]
        I["播放状态 Store"]
        J["UI状态 Store"]
    end

    subgraph "音频引擎层 (Web Audio API)"
        K["AudioContext 管理器"]
        L["精确调度器 (Lookahead Scheduler)"]
        M["减法合成器引擎"]
        N["采样器引擎"]
        O["鼓机引擎"]
        P["效果器链 (混响/延迟/失真/压缩/EQ)"]
        Q["自动化参数控制"]
    end

    subgraph "IO层"
        R["MIDI输入 (Web MIDI API)"]
        S["WAV/MP3 导出"]
        T["JSON 工程保存/加载"]
        U["拖拽音频文件导入"]
    end

    A & B & C & D & E & F & G --> H & I & J
    H & I & J --> L
    L --> M & N & O
    M & N & O --> P
    P --> K
    R --> L
    S & T <--> H
    U --> N
```

## 2. 技术描述

- **前端框架**：React 18 + TypeScript
- **构建工具**：Vite
- **样式方案**：Tailwind CSS 3
- **状态管理**：Zustand
- **UI组件**：自定义Canvas组件 + lucide-react 图标
- **音频引擎**：原生 Web Audio API（AudioContext、OscillatorNode、BiquadFilterNode、GainNode、DelayNode、ConvolverNode、DynamicsCompressorNode、WaveShaperNode）
- **MIDI支持**：Web MIDI API
- **音频导出**：OfflineAudioContext (WAV) + lamejs (MP3)

## 3. 路由定义

| 路由 | 用途 |
|-------|---------|
| / | 主DAW工作台界面 |

单页应用，无多路由。

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    PROJECT ||--o{ TRACK : contains
    TRACK ||--o{ CLIP : contains
    TRACK ||--o{ EFFECT : has
    TRACK ||--|| INSTRUMENT : has
    CLIP ||--o{ NOTE : contains
    CLIP ||--o{ AUTOMATION : has
    INSTRUMENT ||--o{ DRUM_PAD : "if drum machine"
    INSTRUMENT ||--o{ SAMPLE : "if sampler"

    PROJECT {
        string id
        string name
        float bpm
        int timeSignatureNumerator
        int timeSignatureDenominator
        int sampleRate
    }

    TRACK {
        string id
        string name
        string color
        float volume
        float pan
        bool muted
        bool solo
        bool armed
        string instrumentType
    }

    CLIP {
        string id
        string trackId
        float startBeat
        float lengthBeats
        string type "midi/audio"
    }

    NOTE {
        string id
        string clipId
        int pitch "0-127"
        float startBeat
        float lengthBeats
        float velocity "0-1"
    }

    AUTOMATION {
        string id
        string clipId
        string paramName
        Point[] points
    }

    INSTRUMENT {
        string id
        string type "synth/sampler/drum"
        object params
    }

    EFFECT {
        string id
        string trackId
        string type "reverb/delay/distortion/compressor/eq"
        object params
        int order
        bool bypassed
    }
```

### 4.2 目录结构

```
src/
├── components/
│   ├── transport/          # 走带控制
│   ├── rack/               # 轨道机架
│   ├── timeline/           # 时间轴编辑器(Canvas)
│   ├── piano-roll/         # 钢琴卷帘(Canvas)
│   ├── automation/         # 自动化编辑器(Canvas)
│   ├── instruments/        # 合成器/采样器/鼓机面板
│   └── effects/            # 效果器面板
├── audio/
│   ├── AudioEngine.ts      # AudioContext管理
│   ├── Scheduler.ts        # 精确调度器(Lookahead)
│   ├── instruments/        # 各乐器实现
│   └── effects/            # 各效果器实现
├── store/
│   ├── projectStore.ts     # 工程数据状态
│   ├── playbackStore.ts    # 播放状态
│   └── uiStore.ts          # UI状态
├── types/
│   └── index.ts            # 所有TypeScript类型定义
├── utils/
│   ├── midi.ts             # MIDI处理
│   ├── export.ts           # WAV/MP3导出
│   ├── audio.ts            # 音频工具函数
│   └── math.ts             # 数学工具(插值等)
├── hooks/
│   ├── useCanvas.ts        # Canvas渲染钩子
│   └── useKeyboard.ts      # 键盘输入钩子
└── App.tsx
```

## 5. 关键技术实现

### 5.1 精确音频调度
- 使用"Lookahead Scheduler"模式：setInterval每25ms预调度100ms内的事件
- 所有事件使用 `audioContext.currentTime` 作为时间基准
- 使用AudioParam的 `setValueAtTime`、`linearRampToValueAtTime` 实现精确参数变化

### 5.2 减法合成器
- 多振荡器（锯齿波/方波/正弦波/三角波）+ 失谐
- BiquadFilterNode实现低通/高通/带通/带阻滤波
- GainNode实现ADSR包络
- OscillatorNode + GainNode实现LFO调制（滤波器截止频率、振荡器音高）

### 5.3 鼓机
- 8个独立鼓件（Kick、Snare、HatClosed、HatOpen、Tom1、Tom2、Clap、Ride）
- 每个鼓件用合成器生成（Kick用正弦波快速下滑，Snare用噪声+带通等）
- 16步矩阵，每步独立概率/力度

### 5.4 Canvas渲染
- 使用requestAnimationFrame实现60fps流畅渲染
- 时间轴/钢琴卷帘使用离屏Canvas优化
- 事件处理：鼠标坐标→beat时间转换、hit-test检测

### 5.5 音频导出
- 使用OfflineAudioContext离线渲染工程
- 交错声道数据→WAV文件编码
- 集成lame.js实现MP3编码（可选）
