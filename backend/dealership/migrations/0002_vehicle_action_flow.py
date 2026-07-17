from decimal import Decimal

import django.core.validators
import django.db.models.deletion
from django.db import migrations, models


def remove_obsolete_status_values(apps, schema_editor):
    Vehicle = apps.get_model("dealership", "Vehicle")
    Transaction = apps.get_model("dealership", "Transaction")
    Vehicle.objects.filter(status="maintenance").update(status="unavailable")
    Transaction.objects.filter(transaction_type="maintenance").update(transaction_type="operations")
    Transaction.objects.filter(transaction_type="test_drive").update(transaction_type="operations")



class Migration(migrations.Migration):

    dependencies = [
        ("dealership", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(remove_obsolete_status_values, migrations.RunPython.noop),
        migrations.RemoveConstraint(
            model_name="financingapplication",
            name="financing_down_payment_not_above_price",
        ),
        migrations.RenameModel(
            old_name="Appointment",
            new_name="TestDriveRequest",
        ),
        migrations.RemoveField(
            model_name="testdriverequest",
            name="appointment_type",
        ),
        migrations.AlterField(
            model_name="testdriverequest",
            name="location",
            field=models.CharField(default="Daou Motors showroom", max_length=180),
        ),
        migrations.AlterField(
            model_name="testdriverequest",
            name="vehicle",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="test_drive_requests",
                to="dealership.vehicle",
            ),
        ),
        migrations.RenameModel(
            old_name="FinancingApplication",
            new_name="PurchaseRequest",
        ),
        migrations.RemoveField(
            model_name="purchaserequest",
            name="vehicle_price",
        ),
        migrations.AddField(
            model_name="purchaserequest",
            name="payment_method",
            field=models.CharField(
                choices=[("cash", "Cash / bank transfer"), ("finance", "Monthly payment plan")],
                default="finance",
                max_length=20,
            ),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="purchaserequest",
            name="notes",
            field=models.TextField(blank=True),
        ),
        migrations.AlterField(
            model_name="purchaserequest",
            name="payment_method",
            field=models.CharField(
                choices=[("cash", "Cash / bank transfer"), ("finance", "Monthly payment plan")],
                default="cash",
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name="purchaserequest",
            name="down_payment",
            field=models.DecimalField(
                blank=True,
                decimal_places=2,
                max_digits=12,
                null=True,
                validators=[django.core.validators.MinValueValidator(Decimal("0"))],
            ),
        ),
        migrations.AlterField(
            model_name="purchaserequest",
            name="term_months",
            field=models.PositiveSmallIntegerField(
                blank=True,
                null=True,
                validators=[
                    django.core.validators.MinValueValidator(12),
                    django.core.validators.MaxValueValidator(96),
                ],
            ),
        ),
        migrations.AlterField(
            model_name="purchaserequest",
            name="annual_interest_rate",
            field=models.DecimalField(
                blank=True,
                decimal_places=2,
                max_digits=5,
                null=True,
                validators=[
                    django.core.validators.MinValueValidator(Decimal("0")),
                    django.core.validators.MaxValueValidator(Decimal("100")),
                ],
            ),
        ),
        migrations.AlterField(
            model_name="purchaserequest",
            name="vehicle",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="purchase_requests",
                to="dealership.vehicle",
            ),
        ),
        migrations.AddField(
            model_name="tradeinrequest",
            name="desired_vehicle",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="trade_in_requests",
                to="dealership.vehicle",
            ),
        ),
        migrations.DeleteModel(
            name="MaintenanceRequest",
        ),
        migrations.AlterField(
            model_name="vehicle",
            name="status",
            field=models.CharField(
                choices=[
                    ("available", "Available"),
                    ("reserved", "Reserved"),
                    ("sold", "Sold"),
                    ("rented", "Rented"),
                    ("unavailable", "Unavailable"),
                ],
                db_index=True,
                default="available",
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name="transaction",
            name="transaction_type",
            field=models.CharField(
                choices=[
                    ("sale", "Sale"),
                    ("rental", "Rental"),
                    ("trade_in", "Trade-in"),
                    ("operations", "Operations"),
                ],
                max_length=30,
            ),
        ),
    ]
