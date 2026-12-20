# GitHub Actions 워크플로 템플릿

GitHub App 푸시 권한 정책상 `.github/workflows/`에 워크플로 파일을 직접 커밋할 수 없어,
두 워크플로를 이 폴더에 보관합니다. 저장소에서 그대로 확인할 수 있고, 필요할 때 아래처럼 복사해 쓰면 됩니다.

```bash
mkdir -p .github/workflows
cp docs/workflows/*.yml .github/workflows/
git add .github/workflows
git commit -m "ci: enable GitHub Actions workflows"
git push
```

- `deploy-pages.yml` — `main` 푸시 시 빌드 후 GitHub Pages 배포
  (GitHub 저장소 Settings → Pages → Build and deployment → Source를 **GitHub Actions**로 선택)
- `weekly-snapshot.yml` — 매주 월요일 09:15 KST에 GenRank.com API v2로 주간 스냅샷을 갱신해 커밋
  (Repository secrets에 `GENRANK_API_KEY` 등록 필요)

현재 공개 사이트 <https://choibongbong93-star.github.io/genrank-ai-blind-duel/>는
`gh-pages` 브랜치에 올린 정적 빌드 결과로 서빙 중입니다.
