'use client';

import * as React from 'react';
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type Task = {
	id: string;
	title: string;
	status: 'todo' | 'in_progress' | 'review' | 'done';
	priority: string;
};

const cols: Task['status'][] = [
	'todo',
	'in_progress',
	'review',
	'done',
];

export function TasksPage() {
	const [tasks, setTasks] = React.useState<Task[]>([]);

	const load = React.useCallback(async () => {
		const r = await fetch('/api/tasks').then((x) =>
			x.json(),
		);
		setTasks(r.tasks ?? []);
	}, []);

	React.useEffect(() => {
		void load();
	}, [load]);

	async function move(id: string, status: Task['status']) {
		await fetch(`/api/tasks/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ status }),
		});
		void load();
	}

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-semibold">Tasks</h1>
				<p className="text-sm text-zinc-500">
					Kanban board
				</p>
			</div>

			<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
				{cols.map((col) => (
					<Card key={col} className="flex flex-col">
						<CardHeader>
							<CardTitle className="text-sm capitalize">
								{col.replace('_', ' ')}
							</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-1 flex-col gap-2">
							{tasks
								.filter((t) => t.status === col)
								.map((t) => (
									<div
										key={t.id}
										className="rounded-lg border border-zinc-100 bg-white p-3 text-sm shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
									>
										<p className="font-medium">{t.title}</p>
										<Badge className="mt-1">
											{t.priority}
										</Badge>
										<div className="mt-2 flex flex-wrap gap-1">
											{cols
												.filter((c) => c !== col)
												.map((c) => (
													<Button
														key={c}
														type="button"
														size="sm"
														variant="outline"
														className="text-[10px]"
														onClick={() =>
															void move(t.id, c)
														}
													>
														→ {c}
													</Button>
												))}
										</div>
									</div>
								))}
						</CardContent>
					</Card>
				))}
			</div>
		</div>
	);
}
