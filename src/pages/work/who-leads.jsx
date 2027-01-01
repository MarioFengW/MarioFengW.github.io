import React from 'react';
import CasePage, { CaseHead } from '../../components/CasePage';

export default function Page() {
  return <CasePage slug="who-leads" />;
}

export const Head = () => <CaseHead slug="who-leads" />;
