"""Everything around the LED panels.

The panels need root rights, the rest of the program does not. That is why they
run in their own small process (the panel service) without any network access.
The controller sends it commands and frames over a local socket file.
"""
