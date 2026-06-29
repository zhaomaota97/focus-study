/** @type {import('next').NextConfig} */
const nextConfig = {
  // 产出独立运行包，便于做最小的生产 Docker 镜像
  output: 'standalone',
};

export default nextConfig;
