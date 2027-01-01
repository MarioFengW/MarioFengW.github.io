import React from 'react';
import CasePage, { CaseHead } from '../../components/CasePage';

export default function Page() {
  return <CasePage slug="in-and-out" />;
}

export const Head = () => <CaseHead slug="in-and-out" />;
