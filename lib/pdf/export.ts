'use client';

import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export async function exportElementToPdf(
	element: HTMLElement,
	filename: string,
	options?: { scale?: number },
) {
	const scale = options?.scale ?? 2;
	const canvas = await html2canvas(element, {
		scale,
		useCORS: true,
		backgroundColor: '#ffffff',
	});
	const imgData = canvas.toDataURL('image/png');
	const pdf = new jsPDF({
		orientation:
			canvas.width > canvas.height
				? 'landscape'
				: 'portrait',
		unit: 'px',
		format: [canvas.width, canvas.height],
	});
	pdf.addImage(
		imgData,
		'PNG',
		0,
		0,
		canvas.width,
		canvas.height,
	);
	pdf.save(filename);
}
