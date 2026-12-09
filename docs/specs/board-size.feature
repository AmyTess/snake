Feature: Board size setting
  As a player
  I want to choose a board size in Settings
  So that I can play on a smaller or larger board.

  # MVP notes:
  # - Shared scoreboard remains the same for all board sizes.
  # - No free width/height input.
  # - The board size applies to the next new game/restart, not mid-run.
  # - Cell size stays the same, so the canvas becomes smaller or larger.

  Scenario: Medium is the default board size
    Given no board size is saved
    When I open Settings
    Then board size "Medium (20x20)" is selected

  Scenario: Selected board size is persisted
    Given I am in Settings
    When I select board size "Large (24x24)"
    And I reload the page
    And I open Settings
    Then board size "Large (24x24)" is selected

  Scenario: A new game uses the selected board size
    Given board size "Small (16x16)" is selected
    When I start a new game
    Then the board has 16 columns and 16 rows
    And the cell size is unchanged
    And the canvas size matches the 16x16 board

  Scenario: Changing board size does not affect the current round
    Given a round is running on a "Medium (20x20)" board
    When I open Settings
    And I select board size "Large (24x24)"
    Then the current round still uses a 20x20 board
    When I restart the game
    Then the new round uses a 24x24 board

  Scenario Outline: Supported board size presets work
    Given board size "<preset>" is selected
    When I start a new game
    Then the board has <columns> columns and <rows> rows

    Examples:
      | preset         | columns | rows |
      | Small (16x16)  | 16      | 16   |
      | Medium (20x20) | 20      | 20   |
      | Large (24x24)  | 24      | 24   |
