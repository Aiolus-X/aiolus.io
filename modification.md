有以下几点需要修改：

说明：`[x]` 表示已完成并验证，`[ ]` 表示待完成或待确认。

- [x] 1.中文版对应的链接都改成中文链接，比如张亚勤是：https://air.tsinghua.edu.cn/gyair/csyz.htm，GenSI-lab 是最新确认的 https://www.gensi-thuair.com/portal_home（中英文一致），周浩的中英文链接是一样的
- [x] 2.中文版的长夜无明，执我为炬，感觉是不是可以删掉，有点太中二了；或者你有其他建议吗？
- [x] 3.中文版的「项目精选」这个是不是很不正规？精选项目？主要项目？还是什么更牛逼的词，你帮我想一下。英文版是不是应该叫Highlight Projects？
- [x] 4.Highlight Projects下面的蓝色SEED HORIZON-RL都删掉
- [x] 5.KernelAgent项目部分：Scaling Agentic RL to a 1T LLM with 300 turns, 256K context trained on 1,024 GPUs over 150 steps.放一行别换行；每个点都可以加个bullet或者好看的，对应意义的icon；感觉图片都有点大了，所有6张图尺寸都缩小20%；第三张性能图的kernelagent柱子上可以放Aiolus的logo
- [x] 6.FLEX项目部分：把下面的蓝色FLEX删掉；第一句介绍的最后(AGI).有个很难看的换行，要不缩减一下整句防止换行只有几个字母；同样加一下icon；题目Forward Learning from Experience改成Continuous Agentic Evolving with FLEX
- [x] 7.Project Highlights上面有条横线，能不能横向放在Project Highlights的右边（相同水平位置）；另外KernelAgent和FLEX这两个标题可以小一档字号（Project Highlights是一级标题，他们是二级），然后用蓝色或者深蓝色是不是更好？这个我不太确定什么颜色，黑色，蓝色，紫色？
- [x] 8.我感觉图4，5，6都过于幼稚，能不能帮我修正一下，重新生成一下，变得更加高级和科技感？
- [x] 9.现在每个project下面都有三个bullet（icon），但我觉得介绍的内容太少了，可能大家看不懂。所以我想在一些icon下面在加些分点bullet的描述（有些没必要加）。具体来说：

KernelAgent

icon1 Advancing High-performance GPU Kernels Generation with Large-scale Agentic RL System
* a reliable sandbox with isolated workspaces and rubric-based GRM safeguards against reward hacking
* a stable and effective RL training framework, combining Ratchet-raw process rewards with a suite of stabilization techniques
* high-throughput infrastructure based on fully asynchronous rollouts and multi-token prediction.

icon2 Scaling Agentic RL to a 1T LLM with 300 turns, 256K context trained on 1,024 GPUs over 150 steps

icon3 Achieving world-leading GPU kernel generation performance
空格对齐   Accomplish kernel optimization in two hours what takes human experts several days.

Continuous Agentic Evolving with FLEX
icon1 FLEX (Forward Learning from Experience) introduces a new learning paradigm for AI
（保留以下文字，使用与标题文字对齐的普通段落，不显示 bullet 圆点。）
It enables agents to continuously self-evolve through experience, fundamentally overturning the traditional model-training framework based on gradient backpropagation and taking a step toward artificial general intelligence (AGI).

icon2 Continuous self-evolution for performance enhancement during deployment
* Olympiad-level mathematics: enhance the agent performance from 40% to 63% on AIME25
* Chemical retrosynthesis: enhance the agent performance from 20% to 30% on USPTO50k
* Protein fitness prediction: enhance the agent performance from 46% to 60% on ProteinGym
* Exhibiting great enhancement in reasoning and knowledge leverage.

icon3 Knowledge transfer across agents to build collective intelligence
* The experience library is portable and reusable — it can be seamlessly transferred across different agents, enabling two powerful effects that transcend traditional model boundaries.
* These inheritance properties open a path to creating universal experience libraries — single, reusable knowledge modules that can enhance entire AI ecosystems without individual training, enabling a collaborative intelligence paradigm.


- [x] 10.每个project的icon后的文字都加粗一下

## 本轮执行说明（2026-10-06）

- [x] 补充总领句：用精益求精、简洁优雅、可规模化的工程方案，解决真实世界的问题。英文：Solving real-world problems through meticulously crafted, elegant, and scalable engineering.
- 标题采用 `Project Highlights / 代表项目`；项目名采用小一档深蓝色。
- 中文 slogan 已移除，英文保留；切换语言时简介区域仍保持稳定。
- 初版将图 1–6 缩至 80%；按后续要求，除 KernelAgent 训练曲线保留 80% 外，其余五图放大 20% 至 96%。桌面宽度 ≥ 1100px 时 Scaling 标题单行，手机自然换行以避免溢出。
- 第 5、8 项已最后完成：KernelAgent 图在 10 个对应柱子上添加原版 Logo，叠加范围之外的原始图像像素完全不变；FLEX 两张流程图由内置 imagegen 重新生成，性能图按原图 48 个数值使用 matplotlib 精确重绘。原图均保留。
- 配图、生成提示词与数据说明见 `assets/project-refresh/README.md`；性能图可通过 `python3 scripts/render_flex_performance.py` 复现。
- 已在 1440、1280、1100、768、390px 宽度检查中英文布局：标题层级、加粗图标说明、分点数量、五图 96%／训练曲线 80% 的配图宽度、与简介一致的正文字号、桌面单行 Scaling、简介切换稳定性及图像加载均通过。

## 后续确认与调整（2026-10-06）

- [x] 用户确认化学逆合成为 `20% → 30%`；中英文正文同步修正，与 Claude-Sonnet-4.5 的 LLM→FLEX 数据一致，原图数据无须更改。
- [x] 用户确认 GenSI 地址 `https://www.gensi-thuair.com/portal_home` 无需调整，中英文保留该地址。本环境先前的 HTTP 404 仅作为访问记录，不代表此次重新验证成功。
- [x] 交换 KernelAgent 第二、第三点的图标样式，正文与配图顺序保持不变。
- [x] FLEX 第一点下方只去掉 bullet 圆点，完整保留原说明文字，改为与标题文字对齐的普通段落；中英文同步。
- [x] 项目正文、分点、说明文字与个人简介统一字号：桌面 22px、手机 20px；Scaling 长标题在较窄桌面按 20–22px 适配以保持单行。
- [x] KernelAgent 和 FLEX 项目标题增大至最高 40px，仍小于 Project Highlights 一级栏目标题。
- [x] 五张项目图从 80% 放大 20% 至 96%；KernelAgent 第二张训练曲线图仍为 80%。
- [x] 按最终决定保留 KernelAgent 名称；网页与当前使用的配图均未更名。
- [x] 在 KernelAgent 的 Scaling 说明下增加“世界上规模最大的 RL 训练智能体之一。”，英文为“One of the world's largest-scale RL-trained agents.”，作为与标题文字对齐的普通段落。
- [x] FLEX 标题区域提供三个并列 bullet 链接：项目主页、微信推文、arXiv 论文；英文为 Project homepage、Article、Paper，均在新标签页打开。
