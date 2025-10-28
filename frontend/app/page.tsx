"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // ทำการ redirect ไปยังหน้าล็อกอินเมื่อโหลดหน้าแรก
    router.push('/signin');
  }, [router]);

  return (
    <div>กำลังโหลด...</div>
  );
}