# Push to the original GitHub repository

Use the **same repository URL submitted for Evaluation 1**. This local working folder currently has no `.git` directory or configured remote, so it cannot prove or push to that URL by itself. Do not create a replacement repository just for Evaluation 2.

1. Open or clone the original repository and confirm its existing GitHub remote URL before adding these files.
2. Put this project's source in that repository, preserving the `frontend/` and `backend/` folders and the existing repository history. Keep `api/`, `postman/`, `package.json`, `package-lock.json`, `vite.config.js`, `vercel.json`, and `render.yaml` with them.
3. Check the staged file list before committing. Never commit `.env`, `.env.local`, `.vercel/`, `node_modules/`, `dist/`, `backups/`, or local MongoDB data. The project `.gitignore` excludes these when used at the project root.
4. Run `npm ci`, `npm run build`, and `npm test` from the folder containing `package.json` after placing the files in the clone.
5. Each teammate should sign in to their own GitHub account, commit their own reviewed work using their verified email, and push their own branch or pull request. Keep both sets of contributions in this same repository.
6. After the push, redeploy from that repository and verify the production `/api/health` endpoint and the Postman CRUD sequence. Update `EVALUATION_2.md` with the final repository and deployed URLs before presenting.
