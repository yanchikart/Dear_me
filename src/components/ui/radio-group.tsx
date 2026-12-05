import * as Radio from '@radix-ui/react-radio-group';
import type { ComponentProps } from 'react';
export function RadioGroup(props:ComponentProps<typeof Radio.Root>) {return <Radio.Root className="type-options" {...props}/>;}
export function RadioGroupItem(props:ComponentProps<typeof Radio.Item>) {return <Radio.Item className="type-option" {...props}/>;}
