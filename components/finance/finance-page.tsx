'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ExportPdfButton } from '@/components/pdf/export-pdf-button';
import {
	Dialog,
	DialogContent,
	DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Tx = {
	id: string;
	type: string;
	amount: string;
	category: string;
	description: string | null;
	createdAt: string;
};
type Invoice = {
	id: string;
	invoiceNumber: string;
	guestName: string;
	total: string;
	status: string;
	lineItems: { description: string; amount: string }[];
	createdAt: string;
};

export function FinancePage() {
	const [tx, setTx] = React.useState<Tx[]>([]);
	const [invoices, setInvoices] = React.useState<Invoice[]>(
		[],
	);
	const [invOpen, setInvOpen] = React.useState(false);
	const [selected, setSelected] =
		React.useState<Invoice | null>(null);
	const summaryRef = React.useRef<HTMLDivElement>(null);
	const receiptRef = React.useRef<HTMLDivElement>(null);

	const load = React.useCallback(async () => {
		const [t, i] = await Promise.all([
			fetch('/api/finance/transactions').then((r) =>
				r.json(),
			),
			fetch('/api/finance/invoices').then((r) => r.json()),
		]);
		setTx(t.transactions ?? []);
		setInvoices(i.invoices ?? []);
	}, []);

	React.useEffect(() => {
		void load();
	}, [load]);

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-semibold">
						Finance
					</h1>
					<p className="text-sm text-zinc-500">
						Transactions and invoices
					</p>
				</div>
				<ExportPdfButton
					targetRef={summaryRef}
					filename="invoices-summary.pdf"
					label="Export invoices PDF"
				/>
			</div>

			<div
				ref={summaryRef}
				className="space-y-4 rounded-xl bg-white p-4 text-zinc-900"
			>
				<h2 className="text-lg font-semibold">
					Invoice summary
				</h2>
				<table className="w-full text-left text-sm">
					<thead>
						<tr className="border-b">
							<th className="py-2">Invoice</th>
							<th>Guest</th>
							<th>Total</th>
							<th>Status</th>
						</tr>
					</thead>
					<tbody>
						{invoices.slice(0, 20).map((inv) => (
							<tr
								key={inv.id}
								className="border-b border-zinc-100"
							>
								<td className="py-2">
									{inv.invoiceNumber}
								</td>
								<td>{inv.guestName}</td>
								<td>${inv.total}</td>
								<td>{inv.status}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Transactions</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2 text-sm">
						{tx.map((x, i) => (
							<motion.div
								key={x.id}
								initial={{ opacity: 0, x: -6 }}
								animate={{ opacity: 1, x: 0 }}
								transition={{ delay: i * 0.02 }}
								className="flex items-center justify-between rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
							>
								<div>
									<p className="font-medium">
										{x.category}
									</p>
									<p className="text-xs text-zinc-500">
										{x.description}
									</p>
								</div>
								<div className="text-right">
									<p className="font-semibold">
										${Number(x.amount).toLocaleString()}
									</p>
									<Badge>{x.type}</Badge>
								</div>
							</motion.div>
						))}
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between">
						<CardTitle>Invoices</CardTitle>
						<Button
							type="button"
							size="sm"
							onClick={() => setInvOpen(true)}
						>
							New
						</Button>
					</CardHeader>
					<CardContent className="space-y-2">
						{invoices.map((inv) => (
							<button
								key={inv.id}
								type="button"
								onClick={() => setSelected(inv)}
								className="flex w-full items-center justify-between rounded-lg border border-zinc-100 p-3 text-left text-sm hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
							>
								<div>
									<p className="font-medium">
										{inv.invoiceNumber}
									</p>
									<p className="text-xs text-zinc-500">
										{inv.guestName}
									</p>
								</div>
								<div className="text-right">
									<p className="font-semibold">
										${inv.total}
									</p>
									<Badge>{inv.status}</Badge>
								</div>
							</button>
						))}
					</CardContent>
				</Card>
			</div>

			<Dialog
				open={!!selected}
				onOpenChange={() => setSelected(null)}
			>
				<DialogContent>
					<DialogTitle>
						Invoice {selected?.invoiceNumber}
					</DialogTitle>
					{selected && (
						<div className="space-y-3 pt-2">
							<div
								ref={receiptRef}
								className="space-y-3 rounded-lg bg-white p-4 text-zinc-900"
							>
								<p className="text-xs font-medium uppercase text-amber-800">
									Hospitality Group
								</p>
								<p className="text-sm">
									Guest:{' '}
									<strong>{selected.guestName}</strong>
								</p>
								<ul className="text-sm">
									{selected.lineItems.map((l, i) => (
										<li
											key={i}
											className="flex justify-between border-b py-1"
										>
											<span>{l.description}</span>
											<span>${l.amount}</span>
										</li>
									))}
								</ul>
								<p className="text-right font-semibold">
									Total: ${selected.total}
								</p>
							</div>
							<ExportPdfButton
								targetRef={receiptRef}
								filename={`invoice-${selected.invoiceNumber}.pdf`}
								label="Download receipt PDF"
							/>
						</div>
					)}
				</DialogContent>
			</Dialog>

			<Dialog open={invOpen} onOpenChange={setInvOpen}>
				<DialogContent>
					<DialogTitle>New invoice</DialogTitle>
					<form
						className="space-y-3 pt-2"
						onSubmit={async (e) => {
							e.preventDefault();
							const fd = new FormData(e.currentTarget);
							const amt = String(fd.get('amt'));
							await fetch('/api/finance/invoices', {
								method: 'POST',
								headers: {
									'Content-Type': 'application/json',
								},
								body: JSON.stringify({
									invoiceNumber: String(fd.get('num')),
									guestName: String(fd.get('guest')),
									lineItems: [
										{ description: 'Stay', amount: amt },
									],
									subtotal: amt,
									tax: '0',
									total: amt,
									status: 'sent',
								}),
							});
							setInvOpen(false);
							void load();
						}}
					>
						<div>
							<Label htmlFor="num">Invoice #</Label>
							<Input id="num" name="num" required />
						</div>
						<div>
							<Label htmlFor="guest">Guest</Label>
							<Input id="guest" name="guest" required />
						</div>
						<div>
							<Label htmlFor="amt">Amount</Label>
							<Input id="amt" name="amt" required />
						</div>
						<Button type="submit" className="w-full">
							Create
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
