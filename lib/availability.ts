/** Overlap iff start1 < end2 && end1 > start2 */
export function rangesOverlap(
    start1: Date,
    end1: Date,
    start2: Date,
    end2: Date
): boolean {
    return start1 < end2 && end1 > start2
}