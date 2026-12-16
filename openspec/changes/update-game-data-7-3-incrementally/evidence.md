# 7.3 增量证据（2026-12-16）

此表供实施时核对，不是升级成功声明。校验值来自本轮读取的原始字节。新增角色和装备按游戏 ID 与简中名称核对，不以未经合并的分支名称或网站翻译作为规范 ID。

- 自有 [7.2 基线](https://github.com/Wistomize/gscombat/commit/2cb8a66c3cd43d233e4aafbb32e3ef61970cabcb) 的 SQLite 文件 SHA-256：`2011809686cfe4f75131011ac77d942827b43f9226314646d6ce70c5aac5ace3`。实查 123/254/63，普通命座 774，升级补充 41，星锋剑已有 15 条精炼参数。不要取 7.2 初版。
- [官方公告](https://ys.mihoyo.com/main/news/detail/168367)；[AnimeGameData 正式服](https://github.com/DimbreathBot/AnimeGameData/tree/663f2f3ea151be236d223b7fc3860df101edfac4) 提交时间 2026-12-15T23:46:09Z，版本 CNRELWin7.3.0_R50044743_S49994050_D49996788。下表除 store/gi 外均来自此提交。
- [Enka 展示柜数据](https://github.com/EnkaNetwork/API-docs/tree/46a43ab586a6276685281a6996d453b4a33e4b45/store/gi) 是[待合并提交](https://github.com/EnkaNetwork/API-docs/pull/166)，源于较早的 7.3 数据，只作展示柜映射和交叉检查，不能替代正式服数值。

```text
81948749567e8f0d62875e4bb7242643c052dffd68a6e4f12c31021b154d8c29  ExcelBinOutput/AvatarCurveExcelConfigData.json
f4dc5e642ebc12e67521d37545c2269cda847b2c3db81c1609f2a9129f603b02  ExcelBinOutput/AvatarExcelConfigData.json
6d6dc3a1e72f0b741944bf9211d4f9f05de5d1dfd1b68d507fe07e964513afb9  ExcelBinOutput/AvatarPromoteExcelConfigData.json
d8a26dfac9aaf44a059a65cf0bb608b8c7a146a6ca3a7bc4e849ded435b7fa1a  ExcelBinOutput/AvatarSkillDepotExcelConfigData.json
26f6e5eca715e074cdbac89e04a8173bdb78397ec97eb04e00f2b8568d520648  ExcelBinOutput/AvatarSkillExcelConfigData.json
2052a82c3fad5b5caad07bde5fd26ec7212c6ddcc435ce8cc33bd103ba2e0fa6  ExcelBinOutput/AvatarTalentExcelConfigData.json
3a4341bc5432f2a947fcc3e1ea2c2e0619c193a077b46f9aca9aadb004db87a3  ExcelBinOutput/EquipAffixExcelConfigData.json
14f819f8152204cf35f64130e0c12fa1b8a94e4c9508396d348ed6e7f04839ec  ExcelBinOutput/FetterInfoExcelConfigData.json
1e0f3167bbfb0aa570a864471ebf59e9346c57e5a5e8343ce4263585c5c22b8a  ExcelBinOutput/HyperLinkNameExcelConifgData.json
5521f21eac9c5660596a7422503a4dcc4bae7e1361bf01505475aaade911f593  ExcelBinOutput/ProudSkillExcelConfigData.json
d6e1f015be51a052e19e4aba7b049e2a2cff18b72c5d5bed92329efc36220df9  ExcelBinOutput/ReliquaryExcelConfigData.json
580c561bb9bc5d408db486ad1f93a9641696b210de1175aca29e13bd38c9991d  ExcelBinOutput/ReliquarySetExcelConfigData.json
0d9567926a5c82a36ffb3cace4a10741c8e9f54f27fa6fd9c28ac481034b9ff2  ExcelBinOutput/WeaponCurveExcelConfigData.json
c7f7b7fb24a4b17da6c085486e43f8021b12df53d93e97fcbeba55165bd8f397  ExcelBinOutput/WeaponExcelConfigData.json
f54ae4bb7c7e4a4da7b8a2cb5612b3d22fba50d040d075acccef33349e44d049  ExcelBinOutput/WeaponPromoteExcelConfigData.json
ed5db1ac801d70ebeb171058d4294b8f3492a5e5fae336d43acd9fdbd176b668  TextMap/TextMapCHS.json
fdfaba76a406fd19eb9ee14184d158f74e412508d613cca9ffd36736bc55d89a  TextMap/TextMap_MediumCHS.json
d35e6595287c042112644554f5b05d780a25459f215f7ee150be74254b18a45f  store/gi/avatars.json
807eac12d7045c4018253f9d95bcfbdebcc503419a3cb3523923949c88fbc457  store/gi/curves.json
c7fecc886f04693308dfa8825b8be0e42818f0d3d78bc0d6c548ab2b305a7c5d  store/gi/locs.json
241f992db827fe16a84c66f07d5a4d9e9d7f9838b76a984c575c5ee75873c148  store/gi/relics.json
8c066a3839f0e682ac3382f7e33c7f922fc65fb9309bffa367bb020904b12379  store/gi/weapons.json
```

## 主动参数和标识

| 角色 | 角色、技能组 | 普攻／战技／爆发技能 | 固有条目 | 命座 |
|---|---|---|---|---|
| 达妮卡 | 10000147、14701 | 11471／11472／11475 | 1472101、1472201、1472301、1472501 | 1471～1476 |
| 安娜丝塔夏 | 10000149、14901 | 11491／11492／11495 | 1492101、1492201、1492301、1492501 | 1491～1496 |

每组 15 级，按简中标签直接引用的原始参数号保留顺序和内部零，不能过滤非零值重排。以下取 10 级作回归锚点，不代表实际有效天赋等级。

| 参数组 | 宽度 | 原始向量（含时间、消耗等非伤害值） |
|---|---:|---|
| 14731 | 11 | 1.255246，1.148282，0.748825，1.834997，1.2359，2.2355，40，5，1.47441，2.948195，3.682455 |
| 14732 | 13 | 0.769536，1.22112，1.436544，0.68544，4.202496，3220.4138，1.326096，1.213099，0.791086，1.938571，25，16，18 |
| 14739 | 11 | 1.346112，0.795888，0.212544，1.558656，1.193328，0.1，400，0.70272，20，18，60 |
| 14931 | 10 | 0.783173，0.796501，0.499069，0.3621，1.298987，0.867，2.232，1.12336，2.246244，2.80568 |
| 14932 | 23 | 2.1276，2.8368，1.152，0.6048，0.9072，1.128571，0.591278，1.435493，0.529517，0.63779，0.780051，1.170076，0.817367，1.226051，0.992195，1.488292，1.134038，1.701058，1.383677，2.075515，20，15，15 |
| 14939 | 19 | 3.6072，0.3，0.2016，0.3024，4.008，6.012，5.6112，8.4168，0.48096，1.2024，1.8036，2.004，3.006，2.8056，4.2084，20，14，18，50 |

技能和命座正文取 TextMap_MediumCHS，附文按 HyperLinkNameExcelConifgData（源文件拼写）关联 TextMapCHS。附文 11500004 规定辉映互斥且星超导优先；11490001～4 区分加护、封存、凯旋与裁灭；11470001～4 区分心意、护持、荡除与侍者形态。

- 14932：圣冕第 3 项普通冰伤，第 4/5 项为两种星伤；长按普通冰伤 6～10，命中数 1/2/1/3/3，各段末击辉映时改取 11～20 的相应星伤。14939：第 2 项为全队星伤增益，3/4 是圣冕追加，5/6 是凯旋，7/8 是永夜将明，9 是裁灭首段普通冰伤（五击），10～15 是三次星伤。解封战技使用爆发等级，伤害类型不能从天赋槽猜测。
- 14732：第 2/3 项是护持、荡除，4 是后台协同，5/6 是护盾倍率及固定值。14739：第 1、3、4 项是普通雷伤（分别 1、3、1 次），2/5 是辉映额外星伤，6/7 是加攻比例和上限，8 是荡除强化。两人均 C3 提升爆发、C5 提升战技，各加三级；对应空数值数组不代表没有命座效果。

## 装备来源

| 名称 | ID／效果 ID | 核对要点 |
|---|---|---|
| 银昼 | 15517／115517 | 弓，暴伤副属性。攻击和星烁暴伤均按精一至五 40/52/64/76/88%；延时与回能不折算为单次伤害。 |
| 春潮 | 12517／112517 | 双手剑，攻击副属性。常驻与强化加攻各 16/20/24/28/32%；前台两档星超导增伤各 20/25/30/35/40%。核对常驻属性来源避免重复。 |
| 炎烈狮牙 | 12438／112438 | 双手剑，充能副属性。简中名字哈希 986027107。后台 5 秒准备，攻击 20/25/30/35/40%；切入伤害独立，冷却 14 秒。 |
| 肇史之遗 | 15049／215049 | 二件套加攻 18% 取属性列。四件套冰伤暴击 +20%，冰元素星烁另 +20%。 |
| 遥天奉翠华引 | 15050／215050 | 二件套充能 20% 取属性列。四件套正文仅明确战技和爆发增伤 25%，不从额外的 0.3 和 10 推断未来效果。 |

七项简中名称与 Enka 对应，核对过新角色技能映射、三把武器 ID、两套套装及样例部件。15050 的 23871～23880 也存在于正式服原始部件表，须根据套装归属而非前缀校验。运行验收另列如下。

## 正式服能力附证

同一 AnimeGameData 提交，目录 `BinOutput/Ability/Temp/`。仅供机制审阅，不将整份能力文件塞进游戏库。

```text
5df86b76c55c0afb65cecdb6630b2ca2a54fed370b99354a3fa3f61afbb20d53  AvatarAbilities/3727711686618878006.json
2f9cb65cfa85a754c2e27947c9d8a8c7bdcc1982c329411a7fbcf7873beed5f9  AvatarAbilities/15606081449936032415.json
68f9d161404626201e5493670cbc621ebcdddd45fb633ca14d3d49ff00f8ff4d  ConfigAbility_Team.json
f123c8a8eb8ad2f28dff428e0da53d362d3074fd1ae5de92e21ebaa3da2104f1  ConfigAbility_Element.json
```

- 安娜丝塔夏 PermanentSkill_2 的 InitStack 和 ExtraStack 均为 1。TeamAbility_StarSuperconductor_Listen 首次创建写初始值；后续将存储次数复制到角色值并累加额外层，限制 0～12。不得将已修正的角色值作为下轮输入。
- 风旋内部使用 3、6 作为两个档位阈值，StarSwirlInitStack 为 3；不能把原文「二级」直接误作存储次数 2。星扩散增幅按正式服 1492201 参数 0.10 核对，不使用测试服旧值。
- 达妮卡 FormalDress_Guard_State 先取攻击乘比例和形态倍率，再用同一形态倍率缩放上限，最后赋予队伍。C2_SelfDamageExtra 的清扫者分支扣去普通项，按消耗数分摊强化值，不能按每层各 500% 或额外叠加 80%。

## 本地验收记录

- 在线、离线和默认更新入口均生成相同的 7.3 SQLite：`adb2443926ec00fd2f38284e3e5b0811f4bac9bfaf45a43d7bf9909641535732`；
  provenance 内容摘要 `daaea03a9ef1eb1ead2c4294c2b10539fba4166b26c2b84097704edc2bd0fe7c`。7.2 文件摘要未变。
  对旧表逐行 EXCEPT（只排除两个更新的版本元数据项）为空；完整性与外键通过。
- 125 角色、257 武器（含非玩家条目 QuantumCatalyst）、65 套，1832 参数组、49389 项参数。
  新角色 1305 个主动天赋槽、8 个固有组，普通命座 786 条、升级补充 41 条；命座审计 131 形态、0 结构错误。
  旧版待补齐 35 项未因本次版本切换消失。
- 展示柜 138 变体、256 把玩家武器、4205 个圣遗物物品。原映射无删除或替换；
  追加 2 名角色、3 把武器、每套各 30 个物品。离线 C5 样本含两套五部位、精三和 8/9/10 天赋，
  逐角色通过正式入口对照手动配置。15 个本地图标的原图摘要在 Web 图片清单 additionalSources["7.3"]。
- Chrome 本机模式：手动建立两名角色，选择银昼与春潮，强化普攻十击和御前护卫辅助实算有结果；
  切银昼 R5 仅一次单行请求，指定两套装备均成功。7.2 测试存档重新加载后原始字符串不变。
- 达妮卡清扫者的 Q 强化按原始 FormalDress_E2Field_BonusRatio 作用于本体；与清扫御令 1.5 相乘，
  不放大祝歌。层数、有效等级、祝礼上限、受益者和命中类别按候选库回归；未用全队单次总伤替代分段。
- 未计入安娜丝塔夏突破四的星扩散系数 10%（待核实）、炎烈狮牙切入独立伤害、遥天未公布参数、
  延时、循环资源和实际切换次数。这里验证的是已审阅快照口径，不是游戏实机验证。
