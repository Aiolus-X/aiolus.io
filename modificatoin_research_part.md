# Research 修改清单

`[x]` 表示已完成；`[ ]` 表示具体内容待补充。

- [x] 1.整体排版和Project Highlights保持一致
- [x] 2.下面加两句总领句：
* Research taste：Driven by first principles, grounded in theory. Propose Simple and effective methodologies.
* 学术成果：在 TPAMI，TNNLS，ICML，NIPS，CVPR，AAAI 等国际顶级学术期刊/会议发表 10+一作论文
- [x] 3.其他乱七八糟的都删掉，然后和KernelAgent，FLEX一样，分三个板块：LLM Reinforcement Learning，Implicit Neural Representation，Neural Architecture Design；对应的中文是：大模型强化学习，隐式神经表示，神经架构设计
- [x] 4.LLM RL这个部分主要介绍这几个工作：
RIPO
副标题：Beyond Euclidean Clipping: Overcoming Exploration Collapse in LLM RL via
Riemannian Isometric Policy Optimization
 理论突破：攻克强化学习基石算法 PPO 长达十年的底层逻辑缺陷。首次从理论本质上揭示 PPO 隐式采用欧几里得
度量与实际黎曼流形之间存在几何失配，是导致大模型强化学习“探索性崩溃”的根本原因。
 算法创新： 提出理论支持的黎曼等距更新， 在数学底层实现探索与利用的平衡， 并解决长期困扰的训练稳定性难题。
 SOTA 性能： 在 7 项数学竞赛中大幅超越现有算法， 相比 GRPO 提升 35%， 为长程逻辑推理难题提供关键技术路径。
RIPO图
twitter链接：https://x.com/AiolusZero/status/2080173549793522173
推文链接：https://mp.weixin.qq.com/s/iPiVXZCksfcDmEkJ0ad8-g
论文链接：https://openreview.net/forum?id=nSRbKvrmsH&noteId=1Wi3gIODH5
blog链接：https://www.gensi-thuair.com/portal/blogdetail/RIPO

GPPO
Generalized Proximal Policy Optimization: Unify LLM RL Algorithms from the Perspective of Divergence
 理论突破：证明广义 f-divergence trust region 理论，为任意 f-divergence 约束的策略性能单调递增建立理论保障。
 范式创新：提出广义近段策略优化，从散度视角统一 GRPO、DAPO、DPPO、RIPO 等主流 LLM RL 算法，构建
{divergence × estimator}的算法设计范式。 进一步证明， 不同 f-divergence 诱导出不同几何结构与策略更新 dynamics。
 SOTA 性能：在数学推理和代码生成任务中，最优 GPPO 实例相比 GRPO 分别提升 50%和 14%，取得 SOTA 性能。
GPPO图

TAPO
Trajectory-Aware Policy Optimization: Closing the State Distribution Gap in Long-Horizon LLM RL
 理论突破： 首次揭示长程 LLM RL 中策略偏移沿轨迹累积并造成状态分布失配的关键问题， 推导 Off-Policy Gradient
中对应的理论分布校正项，揭示现有 GRPO、GSPO 等方法仅考虑 token/sequence-level policy shift 的局限性。
 算法创新：提出 TAPO，引入基于轨迹的策略分布校正机制，并结合几何均值估计降低方差与长度感知动态裁剪调整领域，有效抑制长程训练中的策略偏移累积，显著提升训练稳定性，持续提升策略性能。
 SOTA 性能：在 8 项数学和代码竞赛中大幅超越现有算法，相比 GRPO 提升 48%和 12%，实现长程 RL 稳定训练。
TAPO图

- [ ] 5.Implicit Neural Representation这个部分主要介绍这几个工作：
（之后更新）
- [ ] 6.Neural Architecture Design这个部分主要介绍这几个工作：
（之后更新）

## 执行记录（2026-10-06）

- [x] Research 采用与 Project Highlights 一致的章节横线、深蓝方向标题、正文与链接样式。
- [x] 顶部使用研究理念与学术成果两条总领句；中英文同步，会议名称使用 NeurIPS（原 NIPS）。
- [x] 移除原来的引号、数字卡片、主题标签与占位研究介绍。
- [x] LLM Reinforcement Learning / 大模型强化学习下按 RIPO → GPPO → TAPO 排列，每项包含副标题、三条贡献与原始配图；正文按本文件提供的内容编写及翻译。
- [x] RIPO 的 Twitter、微信推文、OpenReview 论文、Blog 四个链接完整保留并在新标签页打开；默认无下划线，悬停或键盘聚焦时显示提示。GPPO / TAPO 未添加未提供的外部链接。
- [x] 三张配图保持原始像素与比例，可点击打开原图。
- [x] Implicit Neural Representation / 隐式神经表示与 Neural Architecture Design / 神经架构设计的板块已建立；具体研究内容留待后续，不生成虚构论文。
- [x] 在 1440、1024、768、390px 宽度检查中英文、标题层级、9 条贡献、3 张图片、4 个 RIPO 链接、字体现有基准及横向溢出；Intro / About / Projects 正文保持不变。

第 5、6 项尚未勾选，是因为具体研究工作尚待提供；当前版式与板块已就绪。

## 后续标题调整

- [x] RIPO 标题改为 `RIPO: Riemannian Isometric Policy Optimization` / `RIPO：黎曼等距策略优化`。
- [x] GPPO 标题改为 `GPPO: Generalized Proximal Policy Optimization` / `GPPO：广义近段策略优化`，中文正文的方法名同步。
- [x] TAPO 标题改为 `TAPO: Trajectory-Aware Policy Optimization` / `TAPO：轨迹感知策略优化`。
- [x] 三项副标题删去重复的方法全称，保留各自的研究问题描述；中英文同步。
