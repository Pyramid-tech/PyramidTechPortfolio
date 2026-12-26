'use client';

import { useEffect, useState } from 'react';

import { isChristmasSeason } from '@/lib/season';

const useChristmasSeason = () => {
  const [active, setActive] = useState(false);

  useEffect(() => setActive(isChristmasSeason()), []);

  return active;
};

export default useChristmasSeason;
