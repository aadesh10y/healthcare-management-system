"""
Health Trend Analysis Service
Analyzes vital signs and health metrics over time
Detects anomalies and identifies concerning trends
"""

from datetime import datetime, timedelta
from typing import List, Dict, Optional
import statistics


class HealthTrendAnalyzer:
    """
    Analyzes health data trends over time.
    Detects anomalies, identifies concerning patterns, and provides insights.
    """

    # Normal ranges for vital signs
    NORMAL_RANGES = {
        'bloodPressureSystolic': {'min': 90, 'max': 120, 'unit': 'mmHg', 'critical_low': 70, 'critical_high': 180},
        'bloodPressureDiastolic': {'min': 60, 'max': 80, 'unit': 'mmHg', 'critical_low': 40, 'critical_high': 120},
        'pulse': {'min': 60, 'max': 100, 'unit': 'bpm', 'critical_low': 40, 'critical_high': 150},
        'temperature': {'min': 36.1, 'max': 37.2, 'unit': '°C', 'critical_low': 35.0, 'critical_high': 39.5},
        'bmi': {'min': 18.5, 'max': 24.9, 'unit': 'kg/m²', 'critical_low': 15, 'critical_high': 40},
        'weight': {'min': None, 'max': None, 'unit': 'kg'},  # Patient-specific
        'oxygenSaturation': {'min': 95, 'max': 100, 'unit': '%', 'critical_low': 90, 'critical_high': None},
        'respiratoryRate': {'min': 12, 'max': 20, 'unit': 'breaths/min', 'critical_low': 8, 'critical_high': 30},
        'bloodGlucose': {'min': 70, 'max': 100, 'unit': 'mg/dL', 'critical_low': 50, 'critical_high': 400},
    }

    # Trend thresholds (percentage change that's concerning)
    TREND_THRESHOLDS = {
        'bloodPressureSystolic': {'increase': 15, 'decrease': 15},
        'bloodPressureDiastolic': {'increase': 15, 'decrease': 15},
        'pulse': {'increase': 20, 'decrease': 20},
        'weight': {'increase': 5, 'decrease': 5},  # 5% change is significant
        'bmi': {'increase': 5, 'decrease': 5},
        'bloodGlucose': {'increase': 30, 'decrease': 30},
    }

    def analyze_trends(self, vital_signs_history: List[dict], patient_data: dict = None) -> dict:
        """
        Analyze vital signs trends over time.

        Args:
            vital_signs_history: List of vital signs records with timestamps
            patient_data: Patient demographics for context

        Returns:
            Comprehensive trend analysis with insights and alerts
        """
        if not vital_signs_history:
            return {
                'status': 'insufficient_data',
                'message': 'No vital signs history available for analysis',
                'trends': {},
                'alerts': [],
                'insights': []
            }

        # Sort by date
        sorted_history = sorted(
            vital_signs_history,
            key=lambda x: x.get('date', x.get('timestamp', '')),
            reverse=False
        )

        # Analyze each vital sign
        trends = {}
        alerts = []
        insights = []

        vital_types = ['bloodPressureSystolic', 'bloodPressureDiastolic', 'pulse',
                       'temperature', 'bmi', 'weight', 'oxygenSaturation',
                       'respiratoryRate', 'bloodGlucose']

        for vital_type in vital_types:
            values = self._extract_values(sorted_history, vital_type)
            if len(values) >= 2:
                trend_result = self._analyze_single_trend(vital_type, values)
                trends[vital_type] = trend_result

                # Check for alerts
                trend_alerts = self._check_trend_alerts(vital_type, trend_result)
                alerts.extend(trend_alerts)

        # Generate insights
        insights = self._generate_insights(trends, patient_data)

        # Calculate overall health trajectory
        trajectory = self._calculate_health_trajectory(trends)

        # Detect anomalies
        anomalies = self._detect_anomalies(sorted_history)

        return {
            'status': 'analyzed',
            'data_points': len(sorted_history),
            'date_range': {
                'start': sorted_history[0].get('date', sorted_history[0].get('timestamp', '')),
                'end': sorted_history[-1].get('date', sorted_history[-1].get('timestamp', ''))
            },
            'trends': trends,
            'trajectory': trajectory,
            'anomalies': anomalies,
            'alerts': alerts,
            'insights': insights,
            'details': {
                'algorithm': 'Statistical trend analysis with anomaly detection',
                'analysis_date': datetime.now().isoformat()
            }
        }

    def _extract_values(self, history: List[dict], vital_type: str) -> List[dict]:
        """Extract values for a specific vital type with timestamps."""
        values = []
        for record in history:
            value = record.get(vital_type)
            if value is not None:
                try:
                    values.append({
                        'value': float(value),
                        'date': record.get('date', record.get('timestamp', ''))
                    })
                except (ValueError, TypeError):
                    continue
        return values

    def _analyze_single_trend(self, vital_type: str, values: List[dict]) -> dict:
        """Analyze trend for a single vital sign type."""
        if len(values) < 2:
            return {'status': 'insufficient_data'}

        value_list = [v['value'] for v in values]

        # Calculate statistics
        current = value_list[-1]
        previous = value_list[-2] if len(value_list) >= 2 else current
        first = value_list[0]
        avg = statistics.mean(value_list)
        std_dev = statistics.stdev(value_list) if len(value_list) > 1 else 0
        min_val = min(value_list)
        max_val = max(value_list)

        # Calculate trends
        short_term_change = ((current - previous) / previous * 100) if previous != 0 else 0
        long_term_change = ((current - first) / first * 100) if first != 0 else 0

        # Determine trend direction
        if len(value_list) >= 3:
            trend_direction = self._determine_trend_direction(value_list)
        else:
            trend_direction = 'stable' if abs(short_term_change) < 5 else ('increasing' if short_term_change > 0 else 'decreasing')

        # Check if in normal range
        normal_range = self.NORMAL_RANGES.get(vital_type, {})
        in_normal_range = True
        range_status = 'normal'

        if normal_range.get('min') is not None and current < normal_range['min']:
            in_normal_range = False
            range_status = 'below_normal'
        elif normal_range.get('max') is not None and current > normal_range['max']:
            in_normal_range = False
            range_status = 'above_normal'

        # Check critical values
        is_critical = False
        if normal_range.get('critical_low') is not None and current < normal_range['critical_low']:
            is_critical = True
            range_status = 'critically_low'
        elif normal_range.get('critical_high') is not None and current > normal_range['critical_high']:
            is_critical = True
            range_status = 'critically_high'

        return {
            'current_value': current,
            'previous_value': previous,
            'average': round(avg, 2),
            'std_deviation': round(std_dev, 2),
            'min': min_val,
            'max': max_val,
            'short_term_change_percent': round(short_term_change, 2),
            'long_term_change_percent': round(long_term_change, 2),
            'trend_direction': trend_direction,
            'data_points': len(value_list),
            'in_normal_range': in_normal_range,
            'range_status': range_status,
            'is_critical': is_critical,
            'unit': normal_range.get('unit', '')
        }

    def _determine_trend_direction(self, values: List[float]) -> str:
        """Determine overall trend direction using linear regression concept."""
        n = len(values)
        if n < 3:
            return 'stable'

        # Simple linear regression slope calculation
        x_mean = (n - 1) / 2
        y_mean = sum(values) / n

        numerator = sum((i - x_mean) * (v - y_mean) for i, v in enumerate(values))
        denominator = sum((i - x_mean) ** 2 for i in range(n))

        if denominator == 0:
            return 'stable'

        slope = numerator / denominator

        # Normalize slope relative to mean value
        relative_slope = (slope / y_mean * 100) if y_mean != 0 else 0

        if relative_slope > 2:
            return 'increasing'
        elif relative_slope < -2:
            return 'decreasing'
        else:
            return 'stable'

    def _check_trend_alerts(self, vital_type: str, trend: dict) -> List[dict]:
        """Check for concerning trends and generate alerts."""
        alerts = []

        if trend.get('status') == 'insufficient_data':
            return alerts

        # Critical value alert
        if trend.get('is_critical'):
            alerts.append({
                'type': 'critical',
                'vital': vital_type,
                'message': f"CRITICAL: {vital_type} is at {trend['current_value']} {trend.get('unit', '')} - {trend['range_status']}",
                'severity': 'high',
                'action_required': True
            })

        # Out of normal range alert
        elif not trend.get('in_normal_range'):
            alerts.append({
                'type': 'abnormal',
                'vital': vital_type,
                'message': f"{vital_type} is {trend['range_status']}: {trend['current_value']} {trend.get('unit', '')}",
                'severity': 'medium',
                'action_required': False
            })

        # Significant trend alert
        thresholds = self.TREND_THRESHOLDS.get(vital_type, {'increase': 20, 'decrease': 20})
        long_term_change = trend.get('long_term_change_percent', 0)

        if abs(long_term_change) >= thresholds.get('increase', 20):
            direction = 'increased' if long_term_change > 0 else 'decreased'
            alerts.append({
                'type': 'trend',
                'vital': vital_type,
                'message': f"{vital_type} has {direction} by {abs(long_term_change):.1f}% over the monitoring period",
                'severity': 'medium' if abs(long_term_change) < 30 else 'high',
                'action_required': abs(long_term_change) >= 30
            })

        # High variability alert
        if trend.get('std_deviation', 0) > 0:
            cv = (trend['std_deviation'] / trend['average'] * 100) if trend['average'] != 0 else 0
            if cv > 20:  # Coefficient of variation > 20%
                alerts.append({
                    'type': 'variability',
                    'vital': vital_type,
                    'message': f"{vital_type} shows high variability (CV: {cv:.1f}%)",
                    'severity': 'low',
                    'action_required': False
                })

        return alerts

    def _detect_anomalies(self, history: List[dict]) -> List[dict]:
        """Detect anomalous readings using statistical methods."""
        anomalies = []

        vital_types = ['bloodPressureSystolic', 'bloodPressureDiastolic', 'pulse',
                       'temperature', 'bmi', 'oxygenSaturation', 'bloodGlucose']

        for vital_type in vital_types:
            values = self._extract_values(history, vital_type)
            if len(values) < 4:
                continue

            value_list = [v['value'] for v in values]
            avg = statistics.mean(value_list)
            std_dev = statistics.stdev(value_list)

            # Detect outliers (values beyond 2 standard deviations)
            for v in values:
                if std_dev > 0:
                    z_score = abs((v['value'] - avg) / std_dev)
                    if z_score > 2:
                        anomalies.append({
                            'vital': vital_type,
                            'value': v['value'],
                            'date': v['date'],
                            'z_score': round(z_score, 2),
                            'expected_range': f"{avg - 2*std_dev:.1f} - {avg + 2*std_dev:.1f}",
                            'description': f"Unusual {vital_type} reading detected"
                        })

        return anomalies

    def _calculate_health_trajectory(self, trends: dict) -> dict:
        """Calculate overall health trajectory based on vital sign trends."""
        if not trends:
            return {'status': 'unknown', 'score': 0, 'description': 'Insufficient data'}

        positive_indicators = 0
        negative_indicators = 0
        neutral_indicators = 0
        critical_count = 0

        for vital_type, trend in trends.items():
            if trend.get('status') == 'insufficient_data':
                continue

            # Check if improving, stable, or worsening
            if trend.get('is_critical'):
                critical_count += 1
                negative_indicators += 2

            elif not trend.get('in_normal_range'):
                # Check if trending toward normal
                direction = trend.get('trend_direction', 'stable')
                range_status = trend.get('range_status', 'normal')

                if range_status == 'above_normal' and direction == 'decreasing':
                    positive_indicators += 1
                elif range_status == 'below_normal' and direction == 'increasing':
                    positive_indicators += 1
                elif direction == 'stable':
                    neutral_indicators += 1
                else:
                    negative_indicators += 1

            else:
                # In normal range
                if trend.get('trend_direction') == 'stable':
                    positive_indicators += 1
                else:
                    neutral_indicators += 1

        # Calculate trajectory score (-100 to 100)
        total = positive_indicators + negative_indicators + neutral_indicators
        if total == 0:
            return {'status': 'unknown', 'score': 0, 'description': 'Insufficient data'}

        score = ((positive_indicators - negative_indicators) / total) * 100

        # Determine status
        if critical_count > 0:
            status = 'critical'
            description = f"Critical values detected in {critical_count} vital sign(s). Immediate attention required."
        elif score >= 50:
            status = 'improving'
            description = "Health metrics show positive trends. Continue current health practices."
        elif score >= 0:
            status = 'stable'
            description = "Health metrics are relatively stable. Monitor for any changes."
        elif score >= -50:
            status = 'concerning'
            description = "Some health metrics showing concerning trends. Consider healthcare consultation."
        else:
            status = 'declining'
            description = "Multiple health metrics showing negative trends. Healthcare evaluation recommended."

        return {
            'status': status,
            'score': round(score, 1),
            'description': description,
            'positive_trends': positive_indicators,
            'negative_trends': negative_indicators,
            'stable_trends': neutral_indicators,
            'critical_values': critical_count
        }

    def _generate_insights(self, trends: dict, patient_data: dict = None) -> List[str]:
        """Generate actionable insights from trend analysis."""
        insights = []

        # Blood pressure insights
        if 'bloodPressureSystolic' in trends and 'bloodPressureDiastolic' in trends:
            sys_trend = trends['bloodPressureSystolic']
            dia_trend = trends['bloodPressureDiastolic']

            if sys_trend.get('range_status') == 'above_normal' or dia_trend.get('range_status') == 'above_normal':
                if sys_trend.get('trend_direction') == 'increasing':
                    insights.append("Blood pressure is elevated and trending upward. Consider dietary changes, "
                                   "exercise, and stress management. Consult healthcare provider if persistent.")
                else:
                    insights.append("Blood pressure is elevated but stable. Continue monitoring and maintain "
                                   "healthy lifestyle practices.")

        # Weight/BMI insights
        if 'weight' in trends or 'bmi' in trends:
            weight_trend = trends.get('weight', trends.get('bmi', {}))
            change = weight_trend.get('long_term_change_percent', 0)

            if change > 5:
                insights.append(f"Weight has increased by {change:.1f}%. Review diet and physical activity levels. "
                               "Gradual changes are healthier - aim for sustainable lifestyle modifications.")
            elif change < -5:
                if weight_trend.get('range_status') != 'below_normal':
                    insights.append(f"Weight has decreased by {abs(change):.1f}%. If intentional, great progress! "
                                   "If unintentional, consult healthcare provider.")
                else:
                    insights.append(f"Weight has decreased to below normal range. Nutritional assessment recommended.")

        # Pulse insights
        if 'pulse' in trends:
            pulse = trends['pulse']
            if pulse.get('average', 70) > 90 and pulse.get('range_status') != 'above_normal':
                insights.append("Resting heart rate is on the higher end of normal. Regular cardiovascular exercise "
                               "can help lower resting heart rate over time.")

        # Blood glucose insights
        if 'bloodGlucose' in trends:
            glucose = trends['bloodGlucose']
            if glucose.get('std_deviation', 0) > 30:
                insights.append("Blood glucose shows significant variability. Consistent meal timing and "
                               "carbohydrate intake can help stabilize levels.")

        # General insight if improving
        positive_count = sum(1 for t in trends.values()
                            if t.get('in_normal_range') and t.get('trend_direction') == 'stable')
        if positive_count >= 3:
            insights.append("Multiple vital signs are stable and within normal range. "
                          "Your current health practices appear to be working well.")

        return insights


# Singleton instance
health_trend_analyzer = HealthTrendAnalyzer()
