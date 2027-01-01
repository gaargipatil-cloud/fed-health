
import torch
import torch.nn as nn


class HeartDiseaseModel(nn.Module):

    def __init__(self, input_features=6):
        super().__init__()

        self.network = nn.Sequential(
            nn.Linear(input_features, 16),
            nn.ReLU(),

            nn.Linear(16, 8),
            nn.ReLU(),

            nn.Linear(8, 1)
        )

    def forward(self, x):
        return self.network(x)
