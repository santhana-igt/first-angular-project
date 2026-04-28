const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const port = process.env.PORT || 3000;
const distCandidates = [
  path.join(__dirname, "dist", "first-angular-project", "browser"),
  path.join(__dirname, "dist", "first-angular-project")
];
const clientPath = distCandidates.find((candidate) => fs.existsSync(candidate));

if (!clientPath) {
  console.error("Production build not found. Run `npm run build` before `npm run serve`.");
  process.exit(1);
}

app.use(
  express.static(clientPath, {
    maxAge: "1y",
    setHeaders(res, filePath) {
      const fileName = path.basename(filePath);
      if (fileName === "index.html" || fileName.startsWith("ngsw")) {
        res.setHeader("Cache-Control", "no-store");
      }
    }
  })
);

app.use((request, response) => {
  response.sendFile(path.join(clientPath, "index.html"));
});

app.listen(port, () => {
  console.log(`First Angular Project is running at http://localhost:${port}`);
});
