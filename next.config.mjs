/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fixe la racine du projet, même si un autre package-lock.json existe dans un dossier parent.
  turbopack: { root: import.meta.dirname },
};
export default nextConfig;
