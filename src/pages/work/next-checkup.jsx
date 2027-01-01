import React from 'react';
import CasePage, { CaseHead } from '../../components/CasePage';

export default function Page() {
  return <CasePage slug="next-checkup" />;
}

export const Head = () => <CaseHead slug="next-checkup" />;
