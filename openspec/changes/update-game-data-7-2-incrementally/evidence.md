# 7.2 增量输入核对记录

2026-12-12 使用固定提交逐份读取原始字节，以下为 SHA-256 及相对路径。本文是输入审阅证据，不是运行时清单或已切版声明。实现时应核验实际读取字节，不可在原始内容变化后直接重算哈希放行。

## 自有基线

- 提交 [421e4a1](https://github.com/Wistomize/gscombat/commit/421e4a163b7db7896e6d057e4a77d157b674f561)。
- `packages/game-data/snapshots/7.1/game-data.sqlite` 文件：`c3eee4ac29e80f9f39f3cbbf0d3664b838f8030aa19dff5a62adeff6f10bbe41`。
- 7.1 完整来源记录按紧凑 JSON 摘要：`a763feecf41b62b2fcf23deb044484e5398a0629332f60f9ebb5b657f6b17055`。库内、快照清单一致。
- 原默认指针摘要 `ed667d1049c0a97feeaab4f1c9065e2cb42683202afc8192bd69f7bc06d68e37` 对应移除两段命座补源后的内容，不能用它验完整基线。
- 本库 121 名角色、253 把武器、63 套圣遗物，规范旅行者及七种元素变体按各表原规则统计。不得拿上游版本索引总数替代本库数量。

## 角色、天赋、中文原文、精炼与曲线

[genshin-db](https://github.com/theBowja/genshin-db/tree/8e5badd60b5d894284ccc927a56c9683529d2592/src/data) 的 `src/data/`，提交于 2026-11-05T00:44:50Z。

```text
df5842e9cb571dc55a26d30d14b2f99138ddd0d0bc403b6136baeac91e37652a  stats/characters.json
efa3d6d4bd1b121fab298e556fddf100eb4619d34a0c226d2da21502a3f5f072  stats/weapons.json
d9cdc18aa1d33ba01f8c16effc4699ddb15ca1e905c61d9186b934174e975e71  stats/talents.json
51c4f9c13e61f227af59660f8a89336f1397009d84d7ce479593fd7a4c62709c  curve/characters.json
1beab74a929e0d47b6ce3fe3fe70336544c8990eb8f691ad12988432e9e6957d  curve/weapons.json
6741e6a01fe1bf0ac8eac08d77a495cd781f896021c09e3ee44f21c297fb9473  version/characters.json
39b12a3b598cb8a1ce5dc9b2abcfe83d5cfd8f6ea57d41f1902736860c5f4145  version/weapons.json
14bc9f81fc0c6caee74877e7a763259ae3e6194ca60b4085b84264cbe0a9e894  version/artifacts.json
018f5530ffc13bc94e406ff34af5e035de8033603350d0f1eea9d24db7c42e43  ChineseSimplified/characters/mitya.json
6b26be9a21f5f7b0de0fec3932338ec387075f9ff9297551512351a044d7d84e  ChineseSimplified/characters/valeriy.json
aeb6e9cc549834611d347e21315019c9990cfcfcf454bb1dce91c7cf5139a374  ChineseSimplified/talents/mitya.json
7fdd9dca3564b4c6b1e6bf1a4e907ec2e3000a2295bb7ba0fb2b6486f880fae9  ChineseSimplified/constellations/mitya.json
9305e2281e536437ae5326e1f89cb0429356f54a66ccf6d1f48ed25718e528a9  ChineseSimplified/talents/valeriy.json
2335850fcf5689eeeceb42406b2463e36887a92fe76930b93111ca7a236e02d5  ChineseSimplified/constellations/valeriy.json
c45a97ce2b5fcb11b438d8662e36115c912bcf764befbee4b14244e1845906e2  ChineseSimplified/weapons/starsealededict.json
b71118e73c1e207d45ac1a0b045fa1026cfc52f388cfde34f791d8e9e7870e40  image/weapons.json
```

## 原始数值与第二来源

[AnimeGameData](https://github.com/DimbreathBot/AnimeGameData/tree/a311cd77d7dafbd2bedc7d3cac4e986c6125b586/ExcelBinOutput) 的 `ExcelBinOutput/`：

```text
dbed6b4f540fe24f8d96dc46b545ac2f8c0d0197f38e4b9a4cac0762a569a897  AvatarExcelConfigData.json
c149f12cce4df46aa9af15701a107b42a45feb7716c7f13448ccb6d7b90258b8  AvatarSkillDepotExcelConfigData.json
f573e89101fc47a8a395def6b840f075dd7dfb52d6df69488b9fefbe2b6ab0d4  AvatarTalentExcelConfigData.json
f2cc961874ed0e76b768eb59287979a722a531c334b131f263aa75601a8e0b55  ProudSkillExcelConfigData.json
```

[Genshin Optimizer](https://github.com/frzyc/genshin-optimizer/tree/3872c9d0574b0918522a5cc72eb0036bb59f73ca/libs/gi/stats/src) 的 `libs/gi/stats/src/allStat_gen.json`：`6bd54638af5eb16eccea74e0222954a35a2e4b3014486cd86a308252144e1ffc`。两角色 45 行 × 15 级的主动天赋参数与 genshin-db 逐值一致。其武器精炼表只列常驻暴伤，不能当作完整被动。

## 展示柜与图标

[Enka API-docs](https://github.com/EnkaNetwork/API-docs/tree/a688237beea2c3ebb7ffbe1462016709d32dee96/store/gi) 的 `store/gi/`：

```text
8463585ea4d4ff8279be93d7b57b4e20ee71a15179ae348911830292960cd1ab  avatars.json
1d74f65c33e42a74fdd2a02c001582debefde9bb3bf7f941edd23741eab0428d  weapons.json
846b0706e7d036f8d7fec70b92e6bf9d5cd17c9be44879cb161003c5256ef1a4  locs.json
ab82d963c23c1dac1c7c518f762ab8137b26e9635785ea40d3eefeaafe6d468d  relics.json
```

图标原始字节，前缀 `https://enka.network/ui/`，非转换后的 WebP 摘要。角色图标名来自原始角色表，固定版 genshin-db 的角色图片索引仍缺这两人；法器使用武器图片索引。

```text
85a2fc599123a0a45e2c338b5823128043ec7aebf587a724825e37807fbf5058  UI_AvatarIcon_Mitya.png
743d39d021a501e516a30389f269642f2ffc670e3fe1dca70acec10002cae106  UI_AvatarIcon_Valeriy.png
f7ad1564f3d22625ebdb62a303b8523d4d1f6eaaf7b87af20ff0d5df9967370f  UI_EquipIcon_Catalyst_Chernaya.png
```

| 规范标识 | 游戏 ID | 技能组 | 展示柜普攻 / E / Q | 普通命座 ID | 固有天赋 ID |
|---|---:|---:|---|---|---|
| Mitya | 10000136 | 13601 | 11361 / 11362 / 11364 | 1361–1366 | 1362101、1362201、1362301、1362501 |
| Valeriy | 10000137 | 13701 | 30601 / 30602 / 30605 | 1371–1376 | 1372101、1372201、1372301、1372501 |
| StarsealedEdict | 14525 | — | — | — | — |

## 代表值复核

以下序号为上游中文参数 **从 1 开始** 的编号，倍率为原始小数。不得直接把序号当作从 0 开始的数组下标。多项共用一行标签时，米提亚 Q 的 1、2 依次为攻击、精通；两人下落的双倍率依次为低、高空；瓦列里 E 的 2、3 依次为攻击倍率、固定值。等级各取 1、10、13，完整导入应验证全部 675 个值。

| 角色 | 槽 | 参数 | 含义 | 1 级 | 10 级 | 13 级 |
|---|---|---:|---|---:|---:|---:|
| 米提亚 | auto | 1 | 一段伤害 | 0.587984 | 1.058371 | 1.249466 |
| 米提亚 | auto | 2 | 二段伤害 | 0.483008 | 0.869414 | 1.026392 |
| 米提亚 | auto | 3 | 三段伤害 | 0.690224 | 1.242403 | 1.466726 |
| 米提亚 | auto | 4 | 重击伤害 | 1.3688 | 2.46384 | 2.9087 |
| 米提亚 | auto | 5 | 重击体力消耗 | 50 | 50 | 50 |
| 米提亚 | auto | 6 | 下坠期间伤害 | 0.568288 | 1.12336 | 1.361248 |
| 米提亚 | auto | 7 | 低空/高空坠地冲击伤害 | 1.136335 | 2.246244 | 2.721919 |
| 米提亚 | auto | 8 | 低空/高空坠地冲击伤害 | 1.419344 | 2.80568 | 3.399824 |
| 米提亚 | auto | 9 | 递变聚爆伤害 | 1.68 | 3.024 | 3.57 |
| 米提亚 | auto | 10 | 递变聚爆星超导伤害 | 2.24 | 4.032 | 4.76 |
| 米提亚 | skill | 1 | 短按技能伤害 | 0.9072 | 1.63296 | 1.9278 |
| 米提亚 | skill | 2 | 长按技能伤害 | 1.296 | 2.3328 | 2.754 |
| 米提亚 | skill | 3 | 稳态炉心伤害 | 0.72 | 1.296 | 1.53 |
| 米提亚 | skill | 4 | 稳态炉心消耗递变信标伤害 | 0.8 | 1.44 | 1.7 |
| 米提亚 | skill | 5 | 稳态炉心引爆伤害 | 0.92 | 1.656 | 1.955 |
| 米提亚 | skill | 6 | 侦测炉心持续时间 | 25 | 25 | 25 |
| 米提亚 | skill | 7 | 冷却时间 | 18 | 18 | 18 |
| 米提亚 | burst | 1 | 技能伤害 | 3.336 | 6.0048 | 7.089 |
| 米提亚 | burst | 2 | 技能伤害 | 6.672 | 12.0096 | 14.178 |
| 米提亚 | burst | 3 | 生成递变信标 | 3 | 3 | 3 |
| 米提亚 | burst | 4 | 冷却时间 | 15 | 15 | 15 |
| 米提亚 | burst | 5 | 元素能量 | 60 | 60 | 60 |
| 瓦列里 | auto | 1 | 一段伤害 | 0.324839 | 0.642124 | 0.778103 |
| 瓦列里 | auto | 2 | 二段伤害 | 0.29326 | 0.5797 | 0.70246 |
| 瓦列里 | auto | 3 | 三段伤害 | 0.454175 | 0.897787 | 1.087907 |
| 瓦列里 | auto | 4 | 重击伤害 | 1.00276 | 1.9822 | 2.40196 |
| 瓦列里 | auto | 5 | 臼炮直射·抵近轰击伤害 | 2.292 | 4.1256 | 4.8705 |
| 瓦列里 | auto | 6 | 重击体力消耗 | 20 | 20 | 20 |
| 瓦列里 | auto | 7 | 雷元素伤害增加 | 0.2432 | 0.43776 | 0.5168 |
| 瓦列里 | auto | 8 | 星超导反应伤害增加 | 0.7296 | 1.31328 | 1.5504 |
| 瓦列里 | auto | 9 | 攻斥指令层数 | 15 | 15 | 15 |
| 瓦列里 | auto | 10 | 攻斥指令持续时间 | 18 | 18 | 18 |
| 瓦列里 | auto | 11 | 下坠期间伤害 | 0.639324 | 1.26378 | 1.531404 |
| 瓦列里 | auto | 12 | 低空/高空坠地冲击伤害 | 1.278377 | 2.527025 | 3.062159 |
| 瓦列里 | auto | 13 | 低空/高空坠地冲击伤害 | 1.596762 | 3.15639 | 3.824802 |
| 瓦列里 | skill | 1 | 技能伤害 | 1.66 | 2.988 | 3.5275 |
| 瓦列里 | skill | 2 | 护盾吸收量 | 2.08896 | 3.760128 | 4.43904 |
| 瓦列里 | skill | 3 | 护盾吸收量 | 1309.6384 | 2881.4229 | 3601.824 |
| 瓦列里 | skill | 4 | 护盾持续时间 | 18 | 18 | 18 |
| 瓦列里 | skill | 5 | 冷却时间 | 10 | 10 | 10 |
| 瓦列里 | burst | 1 | 技能伤害 | 1.3512 | 2.43216 | 2.8713 |
| 瓦列里 | burst | 2 | 雷霰重弹伤害 | 0.3152 | 0.56736 | 0.6698 |
| 瓦列里 | burst | 3 | 持续时间 | 12 | 12 | 12 |
| 瓦列里 | burst | 4 | 冷却时间 | 15 | 15 | 15 |
| 瓦列里 | burst | 5 | 元素能量 | 60 | 60 | 60 |

普通命座参数非填充部分（顺序来自原表，与 Optimizer 核对）。C3、C5 的空数值组不能代替中文天赋加级条款；瓦列里 C4 的 0.3 是获取效率，不是额外叠一轮势能上限。

| 角色 | C1 | C2 | C4 | C6 | C3 / C5 |
|---|---|---|---|---|---|
| 米提亚 | 0.4、10、8 | 0.2、123、234 | 3 | 0.34、0.2、0.15 | E / 普攻 |
| 瓦列里 | 6、15、1.5 | 0.08、100、20、18 | 0.3 | 1、7、0.1、0.4 | 普攻 / E |

米提亚的 [100 点固有精通](https://baike.mihoyo.com/ys/obc/content/510137/detail?bbs_presentation_style=no_header) 与原始角色表、Optimizer 的 `char.data.Mitya.baseStats.eleMas` 相符，中文常规面板缺列不能以零填充。
[米提亚技能附文](https://library.keqingmains.com/characters/electro/mitya) 和 [瓦列里技能附文](https://library.keqingmains.com/characters/electro/valeriy) 用于区分两种消耗、角色身份、类别和 4/5、40/100/130、15 的范围。
[米提亚机制记录](https://meropide.cn/chs/characters/%E7%B1%B3%E6%8F%90%E4%BA%9A/theorycraft/) 解释切换不算再次施放、消失不等于消耗；[瓦列里机制记录](https://meropide.cn/chs/characters/%E7%93%A6%E5%88%97%E9%87%8C/theorycraft/) 区分施放时获得势能与已溢出势能。上述链接不是运行时输入，也不等价于独立实机测量。

| 秘星典谕 | 常驻暴伤 | 战技精通 | 每层精通 | 每层辉映对应暴伤 |
|---|---:|---:|---:|---:|
| 精1 | 24% | 48 | 24 | 12% |
| 精2 | 30% | 60 | 30 | 15% |
| 精3 | 36% | 72 | 36 | 18% |
| 精4 | 42% | 84 | 42 | 21% |
| 精5 | 48% | 96 | 48 | 24% |

武器副属性单独读取；中文精炼值按原单位解析，精通不除以 100。

## 实施核对（2026-12-12，本地）

- 7.2 SQLite 初建与离线重建文件 SHA-256 均为 `c2dfbb83e82995ab6632de41b73fa8dcc212e253e501b03cfebaf3a811072630`。通用重建入口也分发到同一增量流程，7.1 源文件仍为上文摘要。文件摘要不同于来源记录的 `dataSha256`。
- 旧队伍：使用 7.2 页面场景分别加载仍标为 7.1 和新建的 7.2 雷国四人配置，单次结果均为 163231.102094（取六位小数），输入没有改写。显式要求不同版本的整份分析请求仍走原来的版本校验。
- 米提亚最终精通 499 / 500 / 501 时，星超导基础提升为 13.972% / 14% / 14%。四条倍率独立登记来源，既有 109 条加至 113 条。首次审计发现缺证，补齐后通过 61 项注册表检查。法尔伽与玛薇卡的测试请求版本改读当前清单，不改原有计算预期。
- 菲林斯＋瓦列里＋芭芭拉：月感电不使用普通基础加值；曾在过滤之前求取攻斥指令的攻击力，造成计算失败。现按命中类型先排除普通加值，混合动作按各段判断。直伤星超导的加值、辅助预览和同精炼武器对比由正式 HTTP 路由交叉核验。
- 生产构建的 API 在内存工作区以 90 级、C6、基础天赋 10/10/10、无圣遗物的米提亚（精一秘星典谕）＋瓦列里（精一无锋剑）逐项请求。六项伤害和两项辅助均返回 200。指令单次 1435.79，解释包含 C3 与 C4；初始护盾 5944.69，解释包含 C5。米提亚重击使用 C5，溢出和引爆使用 C3，C4 追加不借用普攻或战技加级。
- 命座结构审计：774 条普通、41 条升级，0 条结构问题。范围外或主动暂缓不等于已实现；瓦列里 C2 仅接入全队精通，溢出盾量不计。未访问玩家账号、未在游戏客户端实测、未更新线上环境。

### 本地验收

- `pnpm typecheck --concurrency=2`：13/13 任务成功；`pnpm build --concurrency=1`：8/8 任务成功。检查首页与计算页静态产物均显示 7.2，计算页目录含两名新角色及法器。
- 首轮高并发时哥伦比娅、那维莱特 API 及后续 Web 依赖扫描曾超时。未更改超时或跳过用例。修正前述注册表、版本与月感电问题后，以 `VITEST_MAX_WORKERS=3 NODE_OPTIONS=--no-experimental-webstorage pnpm test --env-mode=loose --concurrency=1 --continue` 完整重跑，12/12 任务、1777 项用例全部通过（Game Data 26、Contracts 49、Calculator 82、Content 183、Analyzer 1149、Web 63、API 225）。
- `openspec validate update-game-data-7-2-incrementally --strict`、`git diff --check` 及未跟踪文件审查通过。没有提交、推送、部署或归档。
