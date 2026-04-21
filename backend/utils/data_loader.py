import json, os
from functools import lru_cache

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")


def load(name: str):
    path = os.path.join(DATA_DIR, f"{name}.json")
    with open(path) as f:
        return json.load(f)


@lru_cache(maxsize=None)
def patients():    return load("patients")
@lru_cache(maxsize=None)
def vitals():      return load("vitals")
@lru_cache(maxsize=None)
def lab_results(): return load("lab_results")
@lru_cache(maxsize=None)
def medications(): return load("medications")
@lru_cache(maxsize=None)
def imaging():     return load("imaging")
@lru_cache(maxsize=None)
def staff():       return load("staff")
@lru_cache(maxsize=None)
def beds():        return load("beds")
@lru_cache(maxsize=None)
def appointments():return load("appointments")
@lru_cache(maxsize=None)
def billing():     return load("billing")
@lru_cache(maxsize=None)
def er_visits():   return load("er_visits")
@lru_cache(maxsize=None)
def icu_monitoring():return load("icu_monitoring")
@lru_cache(maxsize=None)
def inventory():   return load("inventory")
@lru_cache(maxsize=None)
def population():  return load("population")
