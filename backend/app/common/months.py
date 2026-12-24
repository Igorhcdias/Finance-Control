import calendar

MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]


def period(day):
    return day.replace(day=1), day.replace(day=calendar.monthrange(day.year, day.month)[1])
