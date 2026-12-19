Feature: Global leaderboard
  As a player
  I want to see and submit scores shared across browsers
  So that I can compare results on different devices

  Scenario: Global leaderboard is unavailable
    Given Supabase environment variables are not configured
    When the player opens the high scores screen
    Then the local scores stored in this browser are shown
    And the screen indicates that the leaderboard is local

  Scenario: Global leaderboard loads successfully
    Given Supabase environment variables are configured
    And the global leaderboard service is reachable
    When the player opens the high scores screen
    Then the top 5 global scores are shown
    And the screen indicates that the leaderboard is global

  Scenario: Global leaderboard falls back on load error
    Given Supabase environment variables are configured
    And the global leaderboard service is not reachable
    When the player opens the high scores screen
    Then the local scores stored in this browser are shown
    And an error message is shown

  Scenario: Save score to global leaderboard
    Given Supabase environment variables are configured
    And the player finished a run with a score greater than 0
    When the player saves their name
    Then the score is sent to the global leaderboard
    And the score is also saved locally as fallback
    And the updated leaderboard is shown

  Scenario: Save falls back when global leaderboard is unavailable
    Given Supabase environment variables are configured
    And the global leaderboard service is not reachable
    When the player saves their score
    Then the score is saved locally
    And an error message is shown
