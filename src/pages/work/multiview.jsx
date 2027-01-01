import React from 'react';
import CasePage, { CaseHead } from '../../components/CasePage';

export default function Page() {
  return <CasePage slug="multiview" />;
}

export const Head = () => <CaseHead slug="multiview" />;
