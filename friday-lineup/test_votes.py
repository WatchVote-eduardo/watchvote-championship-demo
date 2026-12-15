import tempfile
import unittest
from pathlib import Path
from server import Store


class VotingTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.store = Store(str(Path(self.directory.name) / 'votes.sqlite3'))

    def vote(self, watch=5007, choice='yes'):
        return {'id': watch, 'choice': choice, 'reasons': ['Design & dial', 'Movement'], 'experience': 'Neither'}

    def test_four_votes_summary_data_and_persistence(self):
        for watch in (5007, 4882, 4880, 4878):
            self.store.submit('collector-a', self.vote(watch))
        state = Store(self.store.path).snapshot('collector-a')
        self.assertEqual(len(state['votes']), 4)
        self.assertEqual(state['counts']['5007'], {'yes': 27, 'no': 18})
        self.assertEqual(state['votes']['4878']['reasons'], ['Design & dial', 'Movement'])

    def test_repeated_submission_and_edit_do_not_duplicate(self):
        self.store.submit('collector-a', self.vote())
        self.store.submit('collector-a', self.vote())
        self.assertEqual(self.store.snapshot('collector-a')['counts']['5007']['yes'], 27)
        self.store.submit('collector-a', self.vote(choice='no'))
        self.assertEqual(self.store.snapshot('collector-a')['counts']['5007'], {'yes': 26, 'no': 19})

    def test_reset_is_scoped_to_one_visitor_and_retains_seed(self):
        self.store.submit('collector-a', self.vote())
        self.store.submit('collector-b', self.vote(choice='no'))
        self.store.reset('collector-a')
        self.assertEqual(self.store.snapshot('collector-a')['votes'], {})
        self.assertEqual(self.store.snapshot('collector-a')['counts']['5007'], {'yes': 26, 'no': 19})
        self.assertEqual(self.store.snapshot('collector-b')['votes']['5007']['choice'], 'no')

    def test_invalid_ballots_do_not_change_results(self):
        for change in ({'reasons': []}, {'experience': None}, {'id': 1}, {'choice': 'maybe'}, {'reasons': ['unknown']}, {'experience': ['Neither']}):
            with self.assertRaises(ValueError):
                self.store.submit('collector-a', self.vote() | change)
        self.assertEqual(self.store.snapshot('collector-a')['votes'], {})


if __name__ == '__main__':
    unittest.main()
