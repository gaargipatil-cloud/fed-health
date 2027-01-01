MODEL_PARAMETERS = 257
BYTES_PER_PARAMETER = 4

NUM_HOSPITALS = 4
NUM_ROUNDS = 10


def calculate_communication():
    model_size = MODEL_PARAMETERS * BYTES_PER_PARAMETER

    upload_per_round = model_size
    download_per_round = model_size

    total_per_hospital = (
        upload_per_round + download_per_round
    ) * NUM_ROUNDS

    total_communication = total_per_hospital * NUM_HOSPITALS

    print("\nMEDIFED - COMMUNICATION OVERHEAD")
    print("=" * 50)

    print(f"Model parameters: {MODEL_PARAMETERS}")
    print(f"Bytes per parameter: {BYTES_PER_PARAMETER}")
    print(f"Model size: {model_size} bytes")

    print("\nPER HOSPITAL")
    print("-" * 50)
    print(f"Upload per round: {upload_per_round} bytes")
    print(f"Download per round: {download_per_round} bytes")
    print(f"Total for {NUM_ROUNDS} rounds: {total_per_hospital} bytes")

    print("\nENTIRE FEDERATED NETWORK")
    print("-" * 50)
    print(f"Hospitals: {NUM_HOSPITALS}")
    print(f"Rounds: {NUM_ROUNDS}")
    print(f"Total communication: {total_communication} bytes")
    print(f"Total communication: {total_communication / 1024:.2f} KB")

    print("\nCommunication calculation completed!")


if __name__ == "__main__":
    calculate_communication()
