select endpoint_id, count(*) as streak
from deliveries
where status = 'failed'
group by endpoint_id;
