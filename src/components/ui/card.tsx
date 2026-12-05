import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils';
export function Card({className,...props}:ComponentProps<'div'>) {return <div className={cn('card',className)} {...props}/>;}
export function Textarea({className,...props}:ComponentProps<'textarea'>) {return <textarea className={cn('textarea',className)} {...props}/>;}
