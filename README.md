This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

The development command opens the application in your default browser once the
server is ready. You can also open the local address printed in the terminal.

The **Descargar CV** button generates a PDF from the current portfolio data.
Example projects, the example certification and placeholder contact details are
excluded. Update the portfolio through the admin panel to change the PDF. If
the saved data cannot be retrieved, the page warns that the downloaded PDF
uses fallback data; the warning is not included in the PDF.

The page and PDF use the same profile photo. Create a private Supabase Storage
bucket named `profile-photo`, then upload a JPEG or PNG of up to 3 MB from the
admin panel. Until a photo is uploaded, `public/jorge-azul.png` is used as the
fallback. The original JPEG is kept as `public/jorge.jpeg`.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
