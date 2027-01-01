import React from 'react';
import CasePage, { CaseHead } from '../../components/CasePage';

export default function Page() {
  return <CasePage slug="copy-or-keep" />;
}

export const Head = () => <CaseHead slug="copy-or-keep" />;
