export interface Coordinate {
  lat: number;
  lng: number;
}

export interface UserDto {
  id: number;
  username: string;
  email: string;
  avatar: string;
  totalDistance: number;
  totalTerritory: number;
  rank: number;
  createdAt: string;
}

export interface TerritoryDto {
  id: number;
  userId: number;
  username: string;
  polygonJson: string; // Serialized string containing Coordinates e.g., "[{"lat":..., "lng":...}]"
  area: number;
  capturedAt: string;
}

export interface RunEndRequest {
  runId: number;
  distance: number;
  duration: number;
  path: Coordinate[];
}

export interface RunEndResponse {
  success: boolean;
  capturedArea: number;
  message: string;
  runId: number;
  distance: number;
  duration: number;
}
