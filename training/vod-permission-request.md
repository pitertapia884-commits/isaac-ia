# Professional VOD permission request and review checklist

**Project:** ISAAC AI — private educational research prototype for The Binding of Isaac: Repentance+  
**Target build:** Repentance+ 1.9.7.22  
**Use requested:** limited, non-commercial research review and training of a private gameplay agent  
**Status:** template only; no message has been sent and no source is approved.

## English request

Subject: Permission request to review and annotate an Isaac gameplay recording for a private educational AI project

Hello,

I am working on a small educational project that studies gameplay decisions in The Binding of Isaac. I found your recording:

- Video title: [exact title]
- Video URL: [URL]
- Recording date / approximate segment: [date and timestamp]

Would you consider granting written permission for the project to review this recording and create timestamped annotations or derived gameplay features for a private, non-commercial research prototype?

Before using anything, I would like to confirm:

1. Whether you own or control the rights needed to authorize research use of your recording, voice, commentary, and any overlays you created.
2. Whether the recording is a complete, uninterrupted run, which game build it shows, which character and route it uses, and whether any gameplay-changing mods are active.
3. Which access method you explicitly authorize. We will not download, scrape, or extract content from YouTube or Twitch unless the relevant platform terms and permissions expressly allow that method. A creator's permission alone may not override platform restrictions.
4. Whether your permission covers private machine-learning training, timestamped notes, and derived features. We will not republish the recording, soundtrack, game assets, or clips.
5. Whether any third-party rights holder (including rights in game footage, music, or other included material) must separately authorize this use.

The project will keep the source private, attribute it in internal research records, and record the exact scope of any permission. If you do not control all relevant rights, please tell me what is outside your permission.

Thank you for considering it.

## 한국어 요청문

제목: 개인 교육용 AI 프로젝트를 위한 아이작 플레이 영상 검토 및 주석 작성 허가 문의

안녕하세요.

저는 The Binding of Isaac의 플레이 판단을 연구하는 소규모 교육용 프로젝트를 진행하고 있습니다. 아래 영상을 확인했습니다.

- 영상 제목: [정확한 제목]
- 영상 링크: [URL]
- 방송/녹화 날짜 및 확인하려는 구간: [날짜 및 타임스탬프]

해당 영상을 비상업적인 개인 연구 프로토타입에서 검토하고, 시간대별 플레이 판단 주석과 파생 특징을 만드는 데 사용할 수 있도록 서면 허가를 받을 수 있을까요?

사용 전에 다음 사항을 확인하고 싶습니다.

1. 영상 녹화본, 음성, 해설, 직접 제작한 오버레이 등에 필요한 권리를 보유하거나 허가할 권한이 있으신가요?
2. 영상이 처음부터 끝까지 이어지는 한 번의 플레이인지, 어떤 게임 버전인지, 캐릭터와 경로는 무엇인지, 게임플레이에 영향을 주는 모드가 사용되었는지 확인할 수 있을까요?
3. 영상에 접근하는 어떤 방법을 허용하시는지 알려주실 수 있을까요? YouTube 또는 Twitch의 약관과 권한이 명시적으로 허용하지 않는 한, 해당 플랫폼에서 영상을 다운로드하거나 스크래핑·추출하지 않겠습니다. 제작자의 허가만으로 플랫폼 제한이 무효가 되지는 않습니다.
4. 비공개 머신러닝 학습, 타임스탬프가 포함된 메모, 파생 특징 생성까지 허가 범위에 포함될까요? 영상, 음악, 게임 에셋 또는 클립을 재배포하지 않겠습니다.
5. 게임 영상, 음악 등 포함된 제3자 자료에 대해 별도의 권리자 허가가 필요한 부분이 있을까요?

프로젝트 내부 기록에 출처와 허가 범위를 보관하고, 원본 영상은 재게시하지 않겠습니다. 허가할 수 없는 제3자 권리가 있다면 그 범위도 알려주시면 감사하겠습니다.

검토해 주셔서 감사합니다.

## Approval checklist (must all be answered before a source is eligible)

- [ ] Exact source URL and recording ID captured.
- [ ] Written permission is retained, including date, identity/role of grantor, scope, and revocation terms.
- [ ] Permission explicitly covers the intended access method; platform terms also permit that method.
- [ ] Applicable rights in game footage, music, voice, overlays, and other included material are cleared or excluded from the training copy.
- [ ] Full-run boundaries are identified and verified; interruptions, cuts, resets, deaths, and run outcomes are recorded.
- [ ] Target build is visibly or otherwise independently verified as Repentance+ 1.9.7.22.
- [ ] Character, difficulty, route, mods, and relevant game settings are recorded.
- [ ] Training labels are marked as observed or inferred; confidence and evidence timestamp are stored.
- [ ] No hidden game state or true keyboard input is invented from video pixels.
- [ ] Source remains `candidate_only` until all review fields are complete and a separate reviewer approves it.

## Platform and rights notes

- YouTube's third-party training control is off by default. Its current help page says all applicable rights holders must allow training and that unauthorized downloads and scraping are prohibited. The setting is not a blanket permission for a private project or an automatic download right: https://support.google.com/youtube/answer/15509945
- Twitch's Terms of Service prohibit data mining, robots, and downloading materials except where Twitch expressly permits it or a separate written authorization applies: https://www.twitch.tv/p/en/terms-of-service/
- A creator may not own the underlying game visuals, music, sound effects, or other third-party material. Permission for their own recording is not automatically permission for every element appearing in it.
- Do not treat public availability, VOD retention, a creator's streaming history, or a leaderboard result as a training license.

## Dataset compatibility note

The current movement classifier consumes 14 features from `runtime_entity_telemetry_v1`. A normal video does not reveal the port's hidden entity telemetry or the player's actual keyboard inputs. Video review can support strategic annotations; it cannot supply those internal feature vectors unless an independently authorized paired telemetry capture exists. Do not fabricate feature vectors or mark inferred movement as ground truth.
