# Lưu kết quả vào nhánh mẫu
git config user.name "VietKids English Art"; git config user.email "actions@users.noreply.github.com"
git add out; git diff --cached --quiet && exit 0
git commit -qm "$1"
for i in 1 2 3 4 5 6 7 8; do git fetch -q --depth=50 origin "$GITHUB_REF_NAME" && git rebase -q FETCH_HEAD && git push -q origin HEAD:"$GITHUB_REF_NAME" && exit 0; sleep $((i*4)); done; exit 1
