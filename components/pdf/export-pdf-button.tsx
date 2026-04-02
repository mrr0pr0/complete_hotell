'use client';

import { Download } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import { exportElementToPdf } from '@/lib/pdf/export';

export function ExportPdfButton({
	targetRef,
	filename,
	label = 'Export PDF',
}: {
	targetRef: React.RefObject<HTMLElement | null>;
	filename: string;
	label?: string;
}) {
	const [loading, setLoading] = React.useState(false);

	async function onClick() {
		const el = targetRef.current;
		if (!el) return;
		setLoading(true);
		try {
			await exportElementToPdf(el, filename);
		} finally {
			setLoading(false);
		}
	}

	return (
		<Button
			type="button"
			variant="outline"
			size="sm"
			disabled={loading}
			onClick={() => void onClick()}
		>
			<Download className="mr-2 h-4 w-4" />
			{loading ? 'Exporting…' : label}
		</Button>
	);
}
