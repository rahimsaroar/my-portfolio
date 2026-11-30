import { useEffect } from 'react';

const DynamicTitle = () => {
  useEffect(() => {
    const originalTitle = document.title;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // ইউজার যখন অন্য ট্যাবে যাবে
        document.title = "😭 Come back to Mishu's World!";

      } else {
        // ইউজার যখন আবার ফিরে আসবে
        document.title = originalTitle;
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.title = originalTitle;
    };
  }, []);

  return null; // এটি কোনো UI রেন্ডার করবে না, শুধু ফাংশনালিটি
};

export default DynamicTitle;