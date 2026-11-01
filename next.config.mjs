/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // 방문한 페이지의 RSC 응답을 60초 동안 클라이언트에 보관해서 재방문 때 서버 요청을 줄인다
    staleTimes: {
      dynamic: 60,
    },
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        buffer: false,
      };
    }
    return config;
  },
};

export default nextConfig;
