/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  distDir: 'build',
  // webpack: (config, { isServer }) => {
  //   if (!isServer) {
  //     // Prevent Webpack from resolving the Node 'assert' module on the client side
  //     config.resolve.alias = {
  //       ...config.resolve.alias,
  //       assert: false,
  //     };
  //   }
  //   return config;
  // },
};
export default nextConfig;
