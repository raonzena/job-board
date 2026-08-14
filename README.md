# 공고모아

잡코리아, 사람인, 랠릿, 점핏, 원티드에서 **열려 있는 채용공고**만 모아 보여주는 웹앱입니다.

- 직군, 연차, 근무지역, 연봉 필터
- 최근 등록 순 내림차순
- 페이지당 12개, 한 줄에 최대 4개 (반응형)
- 공고 카드에서 원문 사이트로 이동

## 실행

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 엽니다.
<img width="2420" height="3574" alt="job-board-omega-nine vercel app__sources=jobkorea%2Csaramin%2Crallit%2Cjumpit%2Cwanted" src="https://github.com/user-attachments/assets/f1066541-4799-484d-9818-3b0456bba18e" />


## 참고

각 사이트의 공개 검색/목록 API를 서버에서 읽어 정규화합니다. 사이트 응답이 지연되거나 차단되면 해당 출처만 목록에서 빠질 수 있습니다. 연봉은 공개된 공고에만 표시되며, 미공개 공고는 연봉 필터에서도 함께 보여줍니다.
