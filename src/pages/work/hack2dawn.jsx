import React from 'react';
import CasePage, { CaseHead } from '../../components/CasePage';

export default function Page() {
  return <CasePage slug="hack2dawn" />;
}

export const Head = () => <CaseHead slug="hack2dawn" />;
