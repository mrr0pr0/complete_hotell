"use client"

import * as React from 'react'
import { motion } from 'framer-motion'
import {
    eachDayOfInterval,
    endOfMonth,
    format,
    isSameDay,
    isSameMonth,
    startOfMonth
} from "date-fns"
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

type Ev = {
    id: string;
    title: string;
    startsAt: string;
    endsAt: string;
    capacity: number;
};

export function EventsPage() {
    const [month, setMonth] = React.useState(() => startOfMonth(new Date()));
    const [events, setEvents] = React.useState<Ev[]>([]);

    React.useEffect(() => {
    void fetch("/api/wine-events")
        .then((r) => r.json())
        .then((d) => setEvents(d.events ?? []));
    }, []);

    const days= eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });

    function eventsOn(day: Date) {
        return events.filter((e) => isSameDay(new Date(e.startsAt), day));
    }
    return (
        <div className='space-y-6'>
            <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
                <div>
                    <h1 className='text-2xl font-semibold'>Events</h1>
                    <p className='text-sm text-zinc-500'>Wine experiences calender</p>
                </div>
                <div className='flex gap-2'>
                    <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() =>
                            setMonth((m) => startOfMonth(new Date(m.getFullYear(), m.getMonth() - 1)))
                        }
                    >
                        Prev
                    </Button>
                    <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() =>
                            setMonth((m) => startOfMonth(new Date(m.getFullYear(), m.getMonth() + 1)))
                        }
                    >
                        Next
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{format(month, "MMMM yyyy")}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className='grid grid-cols-7 gap-1 text-center text-xs font-medium text-zinc-500'>
                        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
                            <div key={d} className='py-2'>
                                {d}
                            </div>
                        ))}
                    </div>
                    <div className='grid grid-cols-7 gap-1'>
                        {days.map((d) => {
                            const inMonth = isSameMonth(d, month);
                            const evs = eventsOn(d);
                            return (
                                <motion.div
                                    key={d.toISOString()}
                                    className={`min-h-22 rounded-lg border p-1 text-left text-xs ${
                                        inMonth
                                            ? "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
                                            : "border-transparent opacity-40"
                                    }`}
                                >
                                    <div className='font-medium'>{format(d, "d")}</div>
                                    {evs.map((e) => (
                                        <div
                                            key={e.id}
                                            className='mt-1 truncate rounded bg-amber-100 py-0.5 text-[10px] text-amber-950 dark:bg-amber-950/40 dark:text-amber-100'
                                        >
                                            {e.title}
                                        </div>
                                    ))}
                                </motion.div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}