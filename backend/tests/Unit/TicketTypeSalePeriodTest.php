<?php

namespace Tests\Unit;

use App\Models\TicketType;
use Carbon\Carbon;
use Tests\TestCase;

class TicketTypeSalePeriodTest extends TestCase
{
    public function test_ticket_is_purchasable_only_when_in_period_and_stock_available(): void
    {
        $now = Carbon::parse('2026-12-05 12:00:00');

        $active = new TicketType([
            'name' => 'Early Bird',
            'quota' => 50,
            'sold' => 10,
            'sales_starts_at' => '2026-12-01 00:00:00',
            'sales_ends_at' => '2026-12-10 23:59:59',
        ]);

        $this->assertTrue($active->isWithinSalePeriod($now));
        $this->assertTrue($active->isPurchasable($now));
        $this->assertSame('on_sale', $active->saleStatus($now));
    }

    public function test_ticket_is_not_purchasable_when_stock_is_exhausted_even_if_period_active(): void
    {
        $now = Carbon::parse('2026-12-05 12:00:00');

        $soldOut = new TicketType([
            'name' => 'Early Bird',
            'quota' => 50,
            'sold' => 50,
            'sales_starts_at' => '2026-12-01 00:00:00',
            'sales_ends_at' => '2026-12-10 23:59:59',
        ]);

        $this->assertTrue($soldOut->isWithinSalePeriod($now));
        $this->assertFalse($soldOut->isPurchasable($now));
        $this->assertSame('sold_out', $soldOut->saleStatus($now));
    }

    public function test_ticket_is_not_purchasable_when_period_expired_even_if_stock_available(): void
    {
        $now = Carbon::parse('2026-12-12 09:00:00');

        $expired = new TicketType([
            'name' => 'Early Bird',
            'quota' => 50,
            'sold' => 10,
            'sales_starts_at' => '2026-12-01 00:00:00',
            'sales_ends_at' => '2026-12-10 23:59:59',
        ]);

        $this->assertFalse($expired->isWithinSalePeriod($now));
        $this->assertFalse($expired->isPurchasable($now));
        $this->assertSame('expired', $expired->saleStatus($now));
    }

    public function test_ticket_is_not_purchasable_before_sale_starts(): void
    {
        $now = Carbon::parse('2026-12-05 12:00:00');

        $upcoming = new TicketType([
            'name' => 'Presale 1',
            'quota' => 100,
            'sold' => 0,
            'sales_starts_at' => '2026-12-10 00:00:00',
            'sales_ends_at' => '2026-12-31 23:59:59',
        ]);

        $this->assertFalse($upcoming->isWithinSalePeriod($now));
        $this->assertFalse($upcoming->isPurchasable($now));
        $this->assertSame('upcoming', $upcoming->saleStatus($now));
    }

    public function test_ticket_without_sale_dates_is_purchasable_while_stock_exists(): void
    {
        $now = Carbon::parse('2026-12-05 12:00:00');

        $open = new TicketType([
            'name' => 'Reguler',
            'quota' => 30,
            'sold' => 5,
            'sales_starts_at' => null,
            'sales_ends_at' => null,
        ]);

        $this->assertTrue($open->isWithinSalePeriod($now));
        $this->assertTrue($open->isPurchasable($now));
        $this->assertSame('on_sale', $open->saleStatus($now));
    }
}
