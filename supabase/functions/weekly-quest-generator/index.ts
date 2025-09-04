import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ChoreTemplate {
  id: string;
  household_id: string;
  title: string;
  description?: string;
  chore_type: 'once' | 'daily' | 'weekly' | 'monthly';
  daily_custom_days?: boolean;
  daily_days?: number[];
  weekly_frequency?: string;
  weekly_custom_weeks?: number[];
  monthly_timing?: string;
  monthly_day_type?: string;
  monthly_day_value?: number;
  weight: number;
  point_value: number;
  assignment_strategy: string;
  created_by: string;
  created_at: string;
  last_generated_week?: string;
}

interface Profile {
  id: string;
  household_id: string;
  display_name: string;
  profile_type: 'parent' | 'kid';
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client with service role key
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const startTime = Date.now();
    const currentWeekId = getCurrentWeekIdentifier();
    const nextWeekId = getNextWeekIdentifier();
    
    console.log(`🚀 Starting weekly quest generation for week ${nextWeekId}`);

    // Get all active households
    const { data: households, error: householdsError } = await supabaseClient
      .from('households')
      .select('id, name')
      .eq('subscription_active', true);

    if (householdsError) {
      throw new Error(`Failed to fetch households: ${householdsError.message}`);
    }

    let totalQuestsGenerated = 0;
    let totalInstancesCreated = 0;
    const errors: string[] = [];

    // Process each household
    for (const household of households || []) {
      try {
        console.log(`🏠 Processing household: ${household.name} (${household.id})`);
        
        const householdResult = await generateQuestsForHousehold(
          supabaseClient, 
          household.id, 
          nextWeekId
        );
        
        totalQuestsGenerated += householdResult.questsGenerated;
        totalInstancesCreated += householdResult.instancesCreated;
        
        if (householdResult.errors.length > 0) {
          errors.push(...householdResult.errors.map(err => 
            `${household.name}: ${err}`
          ));
        }
        
      } catch (error) {
        const errorMsg = `Failed to process household ${household.name}: ${error.message}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }

    const executionTime = Date.now() - startTime;
    const success = errors.length === 0;

    // Log the generation run
    await supabaseClient
      .from('quest_generation_log')
      .insert({
        household_id: null, // Global log entry
        week_identifier: nextWeekId,
        quests_generated: totalQuestsGenerated,
        instances_created: totalInstancesCreated,
        errors: errors,
        success: success,
        execution_time_ms: executionTime
      });

    const response = {
      success: success,
      week_generated: nextWeekId,
      households_processed: households?.length || 0,
      total_quests_generated: totalQuestsGenerated,
      total_instances_created: totalInstancesCreated,
      execution_time_ms: executionTime,
      errors: errors
    };

    console.log(`✅ Quest generation completed:`, response);

    return new Response(
      JSON.stringify(response),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('❌ Quest generation failed:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );
  }
})

async function generateQuestsForHousehold(
  supabase: any, 
  householdId: string, 
  weekId: string
): Promise<{
  questsGenerated: number;
  instancesCreated: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let questsGenerated = 0;
  let instancesCreated = 0;

  // Get active quest templates for this household
  const { data: questTemplates, error: questsError } = await supabase
    .from('chores')
    .select('*')
    .eq('household_id', householdId)
    .eq('active', true);

  if (questsError) {
    throw new Error(`Failed to fetch quest templates: ${questsError.message}`);
  }

  // Get household members for assignment
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, display_name, profile_type')
    .eq('household_id', householdId);

  if (profilesError) {
    throw new Error(`Failed to fetch household profiles: ${profilesError.message}`);
  }

  const kids = profiles?.filter(p => p.profile_type === 'kid') || [];
  if (kids.length === 0) {
    console.log(`⚠️ No kids found in household ${householdId}, skipping quest generation`);
    return { questsGenerated, instancesCreated, errors };
  }

  const weekStartDate = getWeekStartDate(weekId);

  // Process each quest template
  for (const template of questTemplates || []) {
    try {
      // Skip if we already generated for this week
      if (template.last_generated_week === weekId) {
        continue;
      }

      // Check if this quest should be generated for this week
      const shouldGenerate = await shouldGenerateQuestForWeek(
        template,
        weekStartDate,
        supabase
      );

      if (!shouldGenerate) {
        continue;
      }

      console.log(`📋 Generating instances for quest: ${template.title}`);

      // Generate instances based on assignment strategy
      const newInstances = await generateInstancesForQuest(
        template,
        kids,
        weekId,
        weekStartDate,
        supabase
      );

      instancesCreated += newInstances.length;
      questsGenerated++;

      // Update the template's last generated week
      await supabase
        .from('chores')
        .update({ 
          last_generated_week: weekId,
          next_generation_date: getNextMondayDate()
        })
        .eq('id', template.id);

      console.log(`✅ Created ${newInstances.length} instances for "${template.title}"`);

    } catch (error) {
      const errorMsg = `Failed to generate quest "${template.title}": ${error.message}`;
      console.error(errorMsg);
      errors.push(errorMsg);
    }
  }

  return { questsGenerated, instancesCreated, errors };
}

async function shouldGenerateQuestForWeek(
  template: ChoreTemplate,
  weekStartDate: Date,
  supabase: any
): Promise<boolean> {
  const createdAt = new Date(template.created_at);
  
  switch (template.chore_type) {
    case 'once':
      // One-time quests generate only in the first week after creation
      const creationWeek = getWeekStartDate(getWeekIdentifier(createdAt));
      return weekStartDate.getTime() === creationWeek.getTime() + (7 * 24 * 60 * 60 * 1000);
      
    case 'daily':
      // Daily quests generate every week
      return true;
      
    case 'weekly':
      return shouldGenerateWeeklyQuest(template, weekStartDate, createdAt);
      
    case 'monthly':
      return shouldGenerateMonthlyQuest(template, weekStartDate);
      
    default:
      return false;
  }
}

function shouldGenerateWeeklyQuest(
  template: ChoreTemplate,
  weekStartDate: Date,
  createdAt: Date
): boolean {
  const weeksSinceCreation = Math.floor(
    (weekStartDate.getTime() - createdAt.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );

  const frequency = template.weekly_frequency || 'every';
  if (frequency === 'every') {
    return true; // Every week
  } else if (frequency === 'every_other') {
    return weeksSinceCreation % 2 === 0;
  } else if (frequency === 'every_third') {
    return weeksSinceCreation % 3 === 0;
  } else if (frequency === 'custom') {
    const weekOfMonth = Math.ceil(weekStartDate.getDate() / 7);
    return template.weekly_custom_weeks?.includes(weekOfMonth) || false;
  } else {
    return false;
  }
}

function shouldGenerateMonthlyQuest(
  template: ChoreTemplate,
  weekStartDate: Date
): boolean {
  // Simplified monthly logic - check if target date falls within this week
  const monthStart = new Date(weekStartDate.getFullYear(), weekStartDate.getMonth(), 1);
  let targetDate: Date;

  if (template.monthly_day_type === 'specific') {
    targetDate = new Date(
      weekStartDate.getFullYear(),
      weekStartDate.getMonth(),
      template.monthly_day_value || 1
    );
  } else {
    // Handle weekday-based monthly (simplified for now)
    targetDate = new Date(
      weekStartDate.getFullYear(),
      weekStartDate.getMonth(),
      7 // Placeholder - would need more complex logic
    );
  }

  const weekEnd = new Date(weekStartDate.getTime() + (6 * 24 * 60 * 60 * 1000));
  return targetDate >= weekStartDate && targetDate <= weekEnd;
}

async function generateInstancesForQuest(
  template: ChoreTemplate,
  kids: Profile[],
  weekId: string,
  weekStartDate: Date,
  supabase: any
): Promise<any[]> {
  const instances: any[] = [];

  // Determine assignment targets based on strategy
  let assignmentTargets: string[] = [];

  switch (template.assignment_strategy) {
    case 'smart':
      // Get optimal assignment based on current workload
      const optimalKid = await getOptimalAssignment(kids, template.household_id, supabase);
      assignmentTargets = [optimalKid.id];
      break;
      
    case 'single':
      // For now, assign to first kid (could be random or rotation-based)
      assignmentTargets = [kids[0].id];
      break;
      
    case 'all':
      // Assign to all kids
      assignmentTargets = kids.map(k => k.id);
      break;
      
    case 'group':
      // Group assignment - one instance that any kid can complete
      assignmentTargets = [kids[0].id]; // Primary assignee, but group accessible
      break;
  }

  // Generate due dates based on recurrence type
  const dueDates = generateDueDates(template, weekStartDate);

  // Create instances
  for (const dueDate of dueDates) {
    if (template.assignment_strategy === 'all') {
      // Create separate instance for each kid
      for (const kidId of assignmentTargets) {
        const instance = {
          chore_id: template.id,
          assigned_to: kidId,
          household_id: template.household_id,
          due_date: dueDate.toISOString(),
          status: 'pending',
          week_identifier: weekId,
          generation_batch_id: crypto.randomUUID(),
          created_at: new Date().toISOString()
        };
        instances.push(instance);
      }
    } else {
      // Create single instance
      const instance = {
        chore_id: template.id,
        assigned_to: assignmentTargets[0],
        household_id: template.household_id,
        due_date: dueDate.toISOString(),
        status: 'pending',
        week_identifier: weekId,
        generation_batch_id: crypto.randomUUID(),
        assignment_group: template.assignment_strategy === 'group' ? kids.map(k => k.id) : null,
        created_at: new Date().toISOString()
      };
      instances.push(instance);
    }
  }

  // Insert all instances
  if (instances.length > 0) {
    const { error } = await supabase
      .from('chore_instances')
      .insert(instances);

    if (error) {
      throw new Error(`Failed to insert instances: ${error.message}`);
    }
  }

  return instances;
}

function generateDueDates(template: ChoreTemplate, weekStartDate: Date): Date[] {
  const dates: Date[] = [];

  switch (template.chore_type) {
    case 'once':
      dates.push(new Date(weekStartDate.getTime() + (6 * 24 * 60 * 60 * 1000))); // End of week
      break;
      
    case 'daily':
      if (template.daily_custom_days && template.daily_days) {
        // Generate for specific days
        for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
          const dayOfWeek = dayOffset; // 0 = Sunday
          if (template.daily_days.includes(dayOfWeek)) {
            const dueDate = new Date(weekStartDate.getTime() + (dayOffset * 24 * 60 * 60 * 1000));
            dates.push(dueDate);
          }
        }
      } else {
        // Default to weekdays (Mon-Fri)
        for (let dayOffset = 1; dayOffset <= 5; dayOffset++) {
          const dueDate = new Date(weekStartDate.getTime() + (dayOffset * 24 * 60 * 60 * 1000));
          dates.push(dueDate);
        }
      }
      break;
      
    case 'weekly':
    case 'monthly':
      // Weekly and monthly quests get one instance for the entire week
      dates.push(new Date(weekStartDate.getTime() + (6 * 24 * 60 * 60 * 1000))); // Due at end of week
      break;
  }

  return dates;
}

async function getOptimalAssignment(
  kids: Profile[],
  householdId: string,
  supabase: any
): Promise<Profile> {
  // Calculate current workload for each kid
  const workloads: { [kidId: string]: number } = {};

  for (const kid of kids) {
    const { data: activeInstances } = await supabase
      .from('chore_instances')
      .select(`
        chores (weight)
      `)
      .eq('assigned_to', kid.id)
      .eq('household_id', householdId)
      .eq('status', 'pending');

    const totalWeight = (activeInstances || []).reduce(
      (sum: number, instance: any) => sum + (instance.chores?.weight || 1),
      0
    );
    
    workloads[kid.id] = totalWeight;
  }

  // Return kid with lowest workload
  return kids.reduce((lowest, current) => 
    workloads[current.id] < workloads[lowest.id] ? current : lowest
  );
}

// Utility functions
function getCurrentWeekIdentifier(): string {
  const now = new Date();
  const year = now.getFullYear();
  const week = getWeekNumber(now);
  return `${year}-W${week.toString().padStart(2, '0')}`;
}

function getNextWeekIdentifier(): string {
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const year = nextWeek.getFullYear();
  const week = getWeekNumber(nextWeek);
  return `${year}-W${week.toString().padStart(2, '0')}`;
}

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

function getWeekIdentifier(date: Date): string {
  const year = date.getFullYear();
  const week = getWeekNumber(date);
  return `${year}-W${week.toString().padStart(2, '0')}`;
}

function getWeekStartDate(weekId: string): Date {
  const [year, weekStr] = weekId.split('-W');
  const yearNum = parseInt(year);
  const weekNum = parseInt(weekStr);
  
  const jan4 = new Date(yearNum, 0, 4);
  const jan4Day = jan4.getDay() || 7;
  const mondayOfWeek1 = new Date(jan4.getTime() - (jan4Day - 1) * 24 * 60 * 60 * 1000);
  
  return new Date(mondayOfWeek1.getTime() + (weekNum - 1) * 7 * 24 * 60 * 60 * 1000);
}

function getNextMondayDate(): string {
  const now = new Date();
  const daysUntilMonday = (8 - now.getDay()) % 7 || 7;
  const nextMonday = new Date(now.getTime() + daysUntilMonday * 24 * 60 * 60 * 1000);
  return nextMonday.toISOString();
}
