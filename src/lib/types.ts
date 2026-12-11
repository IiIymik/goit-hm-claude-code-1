export type CharacterStatus = "Alive" | "Dead" | "unknown";
export type CharacterGender = "Female" | "Male" | "Genderless" | "unknown";

export interface LocationRef {
  name: string;
  url: string;
}

export interface Character {
  id: number;
  name: string;
  status: CharacterStatus;
  species: string;
  type: string;
  gender: CharacterGender;
  origin: LocationRef;
  location: LocationRef;
  image: string;
  episode: string[];
  url: string;
  created: string;
}

export interface ApiInfo {
  count: number;
  pages: number;
  next: string | null;
  prev: string | null;
}

export interface CharactersResponse {
  info: ApiInfo;
  results: Character[];
}

/**
 * Every species present in the API. The API has no endpoint for distinct
 * values, so the list is fixed here (it covers all 826 characters).
 */
export const SPECIES = [
  "Human",
  "Alien",
  "Humanoid",
  "Poopybutthole",
  "Mythological Creature",
  "Animal",
  "Robot",
  "Cronenberg",
  "Disease",
  "unknown",
] as const;

export type CharacterSpecies = (typeof SPECIES)[number];

/** Search filters; an empty string means "no filter". */
export interface CharacterFilters {
  name: string;
  status: "" | CharacterStatus;
  species: "" | CharacterSpecies;
  gender: "" | CharacterGender;
}

export const EMPTY_FILTERS: CharacterFilters = {
  name: "",
  status: "",
  species: "",
  gender: "",
};
