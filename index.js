const express = require("express");
const cors = require("cors");
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.static(path.join(__dirname, "build")));
app.use("/fonts", express.static("/usr/share/fonts/truetype/vn-times"));

// API nhận HTML và trả về file PDF
app.post("/print-card", async (req, res) => {
  const { html } = req.body;

  if (!html) {
    return res
      .status(400)
      .json({ success: false, message: "Thiếu dữ liệu HTML" });
  }

  try {
    const browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
    });

    const context = await browser.newContext({
      viewport: { width: 2478, height: 3508 }, // ~8.26 x 11.68 inch ở 300dpi
    });

    const page = await context.newPage();

    await page.setContent(
      `
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            html, body {
                margin: 0;
                padding: 0;
                width: 100%;
                height: 100%;
            }
            @font-face {
                font-family: "VN-Times";
                src: url("http://localhost:5000/fonts/VNTIME.TTF") format("truetype");
                font-weight: normal;
                font-style: normal;
            }

            @font-face {
                font-family: "VN-Times";
                src: url("http://localhost:5000/fonts/VTIMESB.TTF") format("truetype");
                font-weight: bold;
                font-style: normal;
            }

            @font-face {
                font-family: "VN-Times";
                src: url("http://localhost:5000/fonts/VTIMESI.TTF") format("truetype");
                font-weight: normal;
                font-style: italic;
            }

            @font-face {
                font-family: "VN-Times";
                src: url("http://localhost:5000/fonts/VTIMESBI.TTF") format("truetype");
                font-weight: bold;
                font-style: italic;
            }

            body {
                font-family: "VN-Times", Times, serif;
            }

          </style>
        </head>
        <body>
          ${html}
        </body>
      </html>
      `,
      { waitUntil: "networkidle" }
    );

    // Tạo folder output nếu chưa có
    const outputDir = path.join(__dirname, "pdf_output");
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir);
    }

    const filePath = path.join(outputDir, `output-${Date.now()}.pdf`);

    await page.waitForFunction(() => document.fonts.status === "loaded");
    await page.addStyleTag({
      content: `
    body {
          font-family: "VN-Times", Times, serif;
    }

  `,
    });

    const pdfBuffer = await page.pdf({
      printBackground: true,
      path: filePath,
      width: "793.33331",
      height: "11.68in",
      printBackground: false,
      margin: { top: "0in", right: "0in", bottom: "0in", left: "0in" },
    });

    await browser.close();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=output.pdf");
    res.send(pdfBuffer);
  } catch (error) {
    console.error("❌ Lỗi khi xuất PDF:", error);
    res.status(500).json({ success: false, message: "Lỗi server khi in PDF" });
  }
});

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.setContent(`
    <html>
      <head>
        <style>
          body {
            font-family: "Times New Roman", Times, serif;
            font-size: 20px;
          }
        </style>
      </head>
      <body>
        Xin chào PDF bằng Times New Roman
      </body>
    </html>
  `);

  await page.pdf({ path: "test.pdf", format: "A4" });
  await browser.close();
})();

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "build", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server đang chạy tại http://0.0.0.0:${PORT}`);
});
