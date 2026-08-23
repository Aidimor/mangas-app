import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ocxgsgwosqqgtjhuhpsz.supabase.co'
const supabaseKey = 'sb_publishable_0BxvlMdwddPNAQ4p0jha3Q_heufcp6o'

export const supabase = createClient(supabaseUrl, supabaseKey)