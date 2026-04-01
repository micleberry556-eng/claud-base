// ---------------------------------------------------------------------------
// Project templates — starter files for each project type.
// ---------------------------------------------------------------------------

import type { ProjectFile, ProjectType } from "./projects";

/** Returns starter files for the given project type. */
export function getTemplateFiles(type: ProjectType): ProjectFile[] {
  switch (type) {
    case "website":
      return WEBSITE_TEMPLATE;
    case "ecommerce":
      return ECOMMERCE_TEMPLATE;
    case "social":
      return SOCIAL_TEMPLATE;
    case "webapp":
      return WEBAPP_TEMPLATE;
  }
}

// ---------------------------------------------------------------------------
// Minimal placeholder templates — expanded in a later step.
// ---------------------------------------------------------------------------

const WEBSITE_TEMPLATE: ProjectFile[] = [
  { path: "index.html", language: "html", content: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>My Website</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Hello World</h1>\n  <script src="app.js"></script>\n</body>\n</html>` },
  { path: "style.css", language: "css", content: `body {\n  font-family: sans-serif;\n  margin: 0;\n  padding: 2rem;\n}` },
  { path: "app.js", language: "javascript", content: `console.log("Hello from My Website");` },
];

const ECOMMERCE_TEMPLATE: ProjectFile[] = [
  { path: "index.html", language: "html", content: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>My Store</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <header><h1>My Store</h1><nav><a href="#">Cart (0)</a></nav></header>\n  <main id="products"></main>\n  <script src="app.js"></script>\n</body>\n</html>` },
  { path: "style.css", language: "css", content: `body { font-family: sans-serif; margin: 0; }\nheader { display: flex; justify-content: space-between; padding: 1rem 2rem; background: #111; color: #fff; }\n#products { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px,1fr)); gap: 1rem; padding: 2rem; }` },
  { path: "app.js", language: "javascript", content: `const products = [\n  { id: 1, name: "Product A", price: 29.99 },\n  { id: 2, name: "Product B", price: 49.99 },\n];\n\nfunction render() {\n  const el = document.getElementById("products");\n  if (!el) return;\n  el.innerHTML = products.map(p =>\n    \`<div class="product"><h3>\${p.name}</h3><p>$\${p.price}</p><button>Add to Cart</button></div>\`\n  ).join("");\n}\n\nrender();` },
];

const SOCIAL_TEMPLATE: ProjectFile[] = [
  { path: "index.html", language: "html", content: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Social App</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <header><h1>Social</h1></header>\n  <main>\n    <section id="feed"></section>\n    <aside id="profile"></aside>\n  </main>\n  <script src="app.js"></script>\n</body>\n</html>` },
  { path: "style.css", language: "css", content: `body { font-family: sans-serif; margin: 0; }\nheader { padding: 1rem 2rem; background: #1a1a2e; color: #fff; }\nmain { display: grid; grid-template-columns: 1fr 300px; gap: 1rem; padding: 2rem; }\n#feed { display: flex; flex-direction: column; gap: 1rem; }` },
  { path: "app.js", language: "javascript", content: `const posts = [\n  { id: 1, author: "Alice", text: "Hello everyone!", likes: 5 },\n  { id: 2, author: "Bob", text: "Great day today", likes: 3 },\n];\n\nfunction renderFeed() {\n  const el = document.getElementById("feed");\n  if (!el) return;\n  el.innerHTML = posts.map(p =>\n    \`<article class="post"><strong>\${p.author}</strong><p>\${p.text}</p><span>\${p.likes} likes</span></article>\`\n  ).join("");\n}\n\nrenderFeed();` },
];

const WEBAPP_TEMPLATE: ProjectFile[] = [
  { path: "index.html", language: "html", content: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Web App</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <div id="app"></div>\n  <script src="app.js"></script>\n</body>\n</html>` },
  { path: "style.css", language: "css", content: `* { box-sizing: border-box; margin: 0; padding: 0; }\nbody { font-family: sans-serif; background: #f5f5f5; }\n#app { max-width: 960px; margin: 0 auto; padding: 2rem; }` },
  { path: "app.js", language: "javascript", content: `// Web Application entry point\nclass App {\n  constructor(root) {\n    this.root = root;\n    this.state = { count: 0 };\n    this.render();\n  }\n\n  render() {\n    this.root.innerHTML = \`\n      <h1>Web App</h1>\n      <p>Count: \${this.state.count}</p>\n      <button id="inc">Increment</button>\n    \`;\n    this.root.querySelector("#inc")?.addEventListener("click", () => {\n      this.state.count++;\n      this.render();\n    });\n  }\n}\n\nnew App(document.getElementById("app"));` },
  { path: "app.css", language: "css", content: `button { padding: 0.5rem 1rem; cursor: pointer; }` },
];
