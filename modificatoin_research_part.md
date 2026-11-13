# Research 修改清单

`[x]` 表示已完成；`[ ]` 表示尚待完成或补充。

- [x] 1.整体排版和Project Highlights保持一致
- [x] 2.下面加两句总领句：
* Research taste：Driven by first principles, grounded in theory. Propose Simple and effective methodologies.
* 学术成果：在 TPAMI，TNNLS，ICML，NIPS，CVPR，AAAI 等国际顶级学术期刊/会议发表 10+一作论文
- [x] 3.其他乱七八糟的都删掉，然后和KernelAgent，FLEX一样，分三个板块：LLM Reinforcement Learning，Implicit Neural Representation，Neural Architecture Design；对应的中文是：大模型强化学习，隐式神经表示，神经架构设计
- [x] 4.LLM RL这个部分主要介绍这几个工作：
RIPO (ICML 2026)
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

- [x] 5.Implicit Neural Representation这个部分主要介绍这几个工作：
BN-INR (CVPR 2024)
Batch Normalization Alleviates the Spectral Bias in Coordinate Networks
理论创新：首次在 INR 领域引入归一化，通过平均场理论证明能修正 NTK 特征值病态谱，解决频率偏好问题。
 领先性能：在图像表示、CT/MRI 重建、新视角合成等六大多模态信号表示和逆问题求解任务上达到领先水平。
 高国际影响力：美国三院院士（科学、工程、艺术与科学）、应用数学最高奖 Gauss Prize 得主（菲尔兹奖同级）、
AMS/IAM Fellow、 UCLA Stanley Osher 教授在其论文中高度肯定该工作能有效提升 INR 训练稳定性和速度； Leibniz
Price 得主（德国科研最高奖）、德国科学院/英国工程学院院士、MICCAI/IEEE/AMS/AIMBE Fellow，帝国理工学
院 Daniel Rueckert 教授在其论文中高度肯定该工作深刻洞察并全面阐释了 INR 的成功， 是架构创新的代表性工作。
BN图片


Norm-INR (TPAMI, SCI Q1 Top)
Towards the Spectral bias Alleviation by Normalizations in Coordinate Networks
理论突破：深入揭示隐式神经表示频谱偏好的数学本质，并系统性地构建一套基于多维度归一化的频谱调控理论。
 最优性能：提出 CrossNorm 算法，在 3D 表面重建、3D 多视角立体重建、5D 新视角合成等应用取得最优性能。
 高国际影响力： 美国两院院士 （工程、 艺术与科学） 、 G.I. Taylor Medal 得主、 AAAS/SIAM/APS/ASME/AIAA Fellow、布朗大学 George Em Karniadakis 教授在其通信论文中高度肯定该工作对 NTK 谱和频谱偏好自动化调控的作用。
Norm-INR图片

Split-Layer (AAAI 2026)
Enhancing Implicit Neural Representation by Maximizing the Dimensionality of Feature Space
 算法创新：针对神经网络低效表示特征的问题，提出 Split-Layer 重定义网络层结构。建立模型结构与特征空间维度
的理论关系，有效扩展线性特征维度至超高维组合数维度，大幅提升网络可表示的特征范围，显著增强表示能力。
 最优性能：在图像/三维结构表示、CT 重建、新视角合成等信号表示和逆问题求解任务上达到新的最优水平。
SL图片

- [x] 6.Neural Architecture Design这个部分主要介绍这几个工作：
RefConv (TNNLS, SCI Q1 Top)
Re-parameterized Refocusing Convolution for Powerful ConvNets (中文是：重参数化重聚焦卷积构建强大的卷积神经网络)
 算法创新：针对神经网络参数之间缺乏关联导致性能瓶颈的问题，提出创新性的重聚焦学习算法，在模型参数和表
征先验之间建立新的联系，从而学习到新的表征，有效提升神经网络表示能力。
 大幅提升性能： 在识别、 检测、 分割、 攻击等视觉任务上大幅提升现有模型性能， 采用重参数化无需额外推理开销。
 高影响力：所提出算法广泛应用于智能交通与道路检测、医疗影像诊断、工业遥感与生态监测等多个实际场景。
RefConv图片

FalconNet
Factorization for the Light-weight ConvNets
你帮我根据我论文的Abstract，像之前的工作介绍一样简洁有力的总结highlight几个关键点，避免过多细节：
Abstract. Designing light-weight CNN models with little parameters
and Flops is a prominent research concern. However, three significant is-
sues persist in the current light-weight CNNs: i) the lack of architectural
consistency leads to redundancy and hindered capacity comparison, as
well as the ambiguity in causation between architectural choices and per-
formance enhancement; ii) the utilization of a single-branch depth-wise
convolution compromises the model representational capacity; iii) the
depth-wise convolutions account for large proportions of parameters and
Flops, while lacking efficient method to make them light-weight. To ad-
dress these issues, we factorize the four vital components of light-weight
CNNs from coarse to fine and redesign them: i) we design a light-weight
overall architecture termed LightNet, which obtains better performance
by simply implementing the basic blocks of other light-weight CNNs; ii)
we abstract a Meta Light Block, which consists of spatial operator and
channel operator and uniformly describes current basic blocks; iii) we
raise RepSO which constructs multiple spatial operator branches to en-
hance the representational ability; iv) we raise the concept of receptive
range, guided by which we raise RefCO to sparsely factorize the chan-
nel operator. Based on above four vital components, we raise a novel
light-weight CNN model termed as FalconNet. Experimental results val-
idate that FalconNet can achieve higher accuracy with lower number of
parameters and Flops compared to existing light-weight CNNs.
FalconNet图片


## 执行记录（2026-10-06）

- [x] Research 采用与 Project Highlights 一致的章节横线、深蓝方向标题、正文与链接样式。
- [x] 顶部使用研究理念与学术成果两条总领句；中英文同步，会议名称使用 NeurIPS（原 NIPS）。
- [x] 移除原来的引号、数字卡片、主题标签与占位研究介绍。
- [x] LLM Reinforcement Learning / 大模型强化学习下按 RIPO → GPPO → TAPO 排列，每项包含副标题、三条贡献与原始配图；正文按本文件提供的内容编写及翻译。
- [x] RIPO 的 Twitter、微信推文、OpenReview 论文、Blog 四个链接完整保留并在新标签页打开；默认无下划线，悬停或键盘聚焦时显示提示。GPPO / TAPO 未添加未提供的外部链接。
- [x] 三张配图保持原始像素与比例，可点击打开原图。
- [x] Implicit Neural Representation / 隐式神经表示与 Neural Architecture Design / 神经架构设计的板块已建立；现已根据用户补充的内容填入五项工作。
- [x] 在 1440、1024、768、390px 宽度检查中英文、标题层级、9 条贡献、3 张图片、4 个 RIPO 链接、字体现有基准及横向溢出；Intro / About / Projects 正文保持不变。

第 5、6 项的工作内容现已补充并接入，已勾选。

## 后续标题调整

- [x] RIPO 标题改为 `RIPO: Riemannian Isometric Policy Optimization` / `RIPO：黎曼等距策略优化`。
- [x] GPPO 标题改为 `GPPO: Generalized Proximal Policy Optimization` / `GPPO：广义近段策略优化`，中文正文的方法名同步。
- [x] TAPO 标题改为 `TAPO: Trajectory-Aware Policy Optimization` / `TAPO：轨迹感知策略优化`。
- [x] 三项副标题删去重复的方法全称，保留各自的研究问题描述；中英文同步。

## INR / NAS 补全与标题层次（2026-10-06）

- [x] RIPO 追加 `(ICML 2026)`；按用户明确年份修正原清单中的 `20246` 笔误。按后续要求，发表信息统一放在副标题末尾。
- [x] 完成 BN-INR、Norm-INR、Split-Layer、RefConv、FalconNet 的中英文介绍；BN-INR 标注 CVPR 2024，Norm-INR 标注 TPAMI / SCI Q1 Top，Split-Layer 标注 AAAI 2026，RefConv 标注 TNNLS / SCI Q1 Top。
- [x] FalconNet 按所提供摘要提炼三项 highlight：统一轻量架构设计、增强表征能力、更高准确率与更低参数/FLOPs；未添加摘要中没有的实验数值或会议年份。
- [x] 按用户后续要求，BN-INR / Norm-INR 恢复原文中的院士身份、重要奖项和 Fellow 头衔，中英文同步；完整保留 Stanley Osher、Daniel Rueckert、George Em Karniadakis 的学术地位与各自评价。按最新要求取消姓名和头衔的加粗，仅保留“International recognition／高国际影响力”标签加粗。BN-INR 第三点保持一个连续段落，不再手动分段。
- [x] BN 两图并排；Split-Layer 两图并排并按宽高比平衡列宽；FalconNet 第一图通栏，下方第二、第三图并排。
- [x] BN-INR 两图整体、Norm-INR 单图及 FalconNet 最上方单图的宽度与 KernelAgent 第二张训练曲线统一为内容区的 80%；FalconNet 下方两图保持原大小与并排布局，其他配图大小不变，所有图片均保持居中与原始比例。
- [x] GPPO 和 TAPO 配图同步缩小至内容区的 80%，与 KernelAgent 第二张训练曲线同宽；保持居中和原始比例，点击仍可查看原图，中英文同步生效。
- [x] 2026-10-07：RIPO 配图也缩小至内容区的 80%，与 GPPO、TAPO 同宽；保持居中和原始比例，中英文同步生效。
- [x] 2026-10-07：Projects 与 Research 标题下的总领文字统一使用现有深蓝色，包括研究理念、学术成果的加粗标签与列表圆点；中英文同步，工作正文颜色保持不变。
- [x] 所有九张新增科研图均保留原始 PNG，可点击查看；网页加载像素一致的无损 WebP，未改动样本、数据或公式。
- [x] 两个项目与八项论文标题统一增加浅蓝色高亮条、深蓝侧线；名称和已有链接位于条内，副标题、发表信息与正文位于条外。
- [x] 五项会议／期刊信息移至对应中英文副标题末尾；与副标题保持相同字体、字号、字重和颜色，不再单独缩小或变色。
- [x] 已在 1440、1024、768、390px 下检查双语内容、10 个标题条、12 张研究配图、BN/SL 同排、FalconNet 三图布局、链接与无横向溢出。
- [ ] 可选的 AI 结构图重绘未完成：内置 imagegen 两次返回无关照片，结果均已拒绝；本版保留科研原图与其数据，未使用不可靠的生成图替换。

## 个人照片更新（2026-10-07）

- [x] 按用户选择上传新发型 v2，并在中英文页面替换头像；保留原照片及 v2 PNG 原图，网页使用像素一致的无损 WebP，构图、比例和布局保持不变。
- [x] 将新发型 v1、v2 两张 PNG 原图一并保存在 GitHub 仓库的 assets 目录中，网页继续使用 v2。

## 页面地址（2026-10-07）

- [x] 进入主内容后使用 `/aiolus.io/main`，左上角 Logo 返回同一地址；中英文共用路径，保留章节锚点。
- [x] 增加 GitHub Pages 静态入口，支持直接访问、刷新与浏览器前进／后退；不复制正文，不依赖 404 页面。
- [x] 新增 12 项路由单元测试并配置 GitHub Actions；本地浏览器检查项目子路径与根路径、桌面／手机、所有进入方式、Logo／章节导航、刷新、双语及动画中途后退，无脚本错误或资源 404。

## 自定义域名与私有仓库（2026-10-07）

- [x] 创建 Cloudflare Pages 项目 `aiolus-io`，将当前线上版本迁移至 Cloudflare。
- [x] 绑定 `aiolus.io`，配置指向 `aiolus-io.pages.dev` 的 DNS；域名验证和 HTTPS 均已激活。
- [x] 新地址为 `https://aiolus.io/` 和 `https://aiolus.io/main`；验证桌面、手机、刷新、头像与中英文切换。
- [x] 配置 GitHub Actions 自动部署，凭证仅保存在 GitHub Actions Secrets；24 项路由与部署边界测试通过。
- [x] 部署包仅包含受版本管理的网页文件及图片／字体，排除修改笔记、仓库元数据、凭证及未发布预览。
- [x] GitHub 仓库 `Aiolus-X/aiolus.io` 已设为 private，并经 API 回读确认。

## 手机端加载优化（2026-10-07）

- [x] 首页不再提前下载隐藏头像；直接打开主页面时不再下载隐藏的星球背景和首页字标，预加载与当前页面一致。
- [x] 头像增加 480／768／1024px 高质量 WebP 版本，约 19–65 KB；保留原始 PNG 和无损版本，显示比例和排版不变。
- [x] Logo、首页字标及六张 PNG 项目／科研图转换为像素一致的无损 WebP；科研图原图链接和数据保持不变。
- [x] 仅对带内容哈希的优化图片启用长期缓存；`/main` 的入口跳转改为内联，省去一次串行模块请求。
- [x] 32 项单元测试通过；浏览器验证中英文、桌面／手机、原有进入方式、导航、刷新及前进后退。
- [x] 相同模拟手机冷启动条件（390×844、DPR 3、150ms 延迟、200KB/s 下行、4× CPU 降速）下，首页初始传输 2,160,049 → 635,273 字节（减少 70.6%），主页面 2,162,307 → 317,540 字节（减少 85.3%）；这是受控测试，不代表所有真实移动网络的加载时长。

## 私人日记（2026-11-13）

- [x] 在 Blogs／博客右侧加入 Diary／日记，支持密码弹窗和中英文页面；正文与图片均须服务端登录后读取。
- [x] 自选日期、新增文字／照片、日期倒序单行预览、点击展开、行内编辑、右下角修改／删除、锁定退出。
- [x] D1 持久保存正文、图片与备份任务；上传最多九张照片，自动缩小压缩，不依赖浏览器本地缓存。
- [x] 私有 Daily 仓库按日期／独立条目目录备份，正文为日期命名的 TXT，图片为独立文件；同日多条不覆盖，备份失败可重试。
- [x] 密码只保存服务端加盐哈希，Token 只保存 Cloudflare Secrets；安全 Cookie、登录限速、同源写入、私有图片和禁止缓存均已实现。
- [x] 本地浏览器验证桌面／手机完整 CRUD、照片、双语、刷新、登录退出；Cloudflare 本地运行时验证 D1 图片字节持久化，测试数据未写入生产日记。
- [x] 52 项自动化测试及 GitHub Actions 部署通过；上线后使用独立标记的临时条目验证真实 D1 保存、刷新读取、GitHub 私有仓库 TXT／图片备份和未登录访问拒绝。该临时条目已从日记列表及最新备份删除，备份队列为空（私有 Git 历史保留测试提交）。
